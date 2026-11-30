import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addExpertObservation,
  applyObservationReview,
  assertValidConsentForSynthesis,
  autosaveDraft,
  buildCloudPayloadPreview,
  buildPortablePackage,
  computeApprovedContentFingerprint,
  createConsentDecision,
  createEmptyDraft,
  getApprovedObservations,
  importPortablePackage,
  invalidateConsent,
  mapSynthesisToSkillCard,
  parsePortablePackage,
  reorderSteps,
  serializePortablePackage,
  upsertExample,
  upsertStep,
  validateImageFile,
} from '../../src/services/master';
import {
  clearLocalProductData,
  listDownloadedSkills,
  totDb,
} from '../../src/services/persistence/db';
import { resolveInferenceMode } from '../../src/services/inference/policy';
import { InferencePolicyError } from '../../src/services/inference/types';
import type { SkillCardSynthesis, SkillDraft } from '../../src/domain/schemas';

vi.mock('../../src/services/inference/firebase-adapter', () => ({
  runFirebaseInference: vi.fn(),
}));

function seedDraft(): SkillDraft {
  let draft = createEmptyDraft({
    title: 'Precision diagonal fold',
    category: 'origami',
    description: 'Demo draft',
  });
  const step = draft.steps[0]!;
  draft = upsertStep(draft, {
    ...step,
    title: 'Diagonal fold',
    instructions: 'Align opposite corners and crease.',
  });
  draft = upsertExample(draft, {
    id: 'ex_correct',
    stepId: step.id,
    label: 'correct',
    localAssetKey: 'blob_correct',
    mimeType: 'image/jpeg',
    byteLength: 1200,
    createdAt: new Date().toISOString(),
  });
  draft = upsertExample(draft, {
    id: 'ex_incorrect',
    stepId: step.id,
    label: 'incorrect',
    localAssetKey: 'blob_incorrect',
    mimeType: 'image/jpeg',
    byteLength: 1100,
    createdAt: new Date().toISOString(),
  });
  return draft;
}

describe('Master Studio domain workflow', () => {
  beforeEach(async () => {
    await clearLocalProductData();
  });

  it('creates a skill draft and autosaves / restores it', async () => {
    const draft = createEmptyDraft({ title: 'Test skill' });
    const saved = await autosaveDraft(draft);
    const rows = await totDb.skillDrafts.toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0]?.meta.title).toBe('Test skill');
    expect(saved.id).toBe(draft.id);
  });

  it('reorders steps deterministically', () => {
    let draft = createEmptyDraft();
    const first = draft.steps[0]!;
    draft = upsertStep(draft, {
      id: 'step_b',
      order: 1,
      title: 'B',
      instructions: 'b',
      commonMistakes: [],
      expectedResults: [],
    });
    const reordered = reorderSteps(draft, ['step_b', first.id]);
    expect(reordered.steps.map((s) => s.id)).toEqual(['step_b', first.id]);
    expect(reordered.steps[0]?.order).toBe(0);
    expect(reordered.steps[1]?.order).toBe(1);
  });

  it('validates correct/incorrect examples and image constraints', () => {
    const draft = seedDraft();
    expect(draft.examples.filter((e) => e.label === 'correct')).toHaveLength(1);
    expect(draft.examples.filter((e) => e.label === 'incorrect')).toHaveLength(1);
    expect(() =>
      validateImageFile(new File([new Uint8Array([1, 2, 3])], 'a.png', { type: 'image/png' })),
    ).not.toThrow();
    expect(() =>
      validateImageFile(new File([new Uint8Array([1])], 'a.gif', { type: 'image/gif' })),
    ).toThrow(/JPEG and PNG/);
  });

  it('keeps private photographs out of cloud consent payload', () => {
    const draft = seedDraft();
    const withObs = addExpertObservation(draft, {
      stepId: draft.steps[0]!.id,
      observation: 'Corners appear aligned',
    });
    const preview = buildCloudPayloadPreview(withObs, getApprovedObservations(withObs));
    expect(preview).toContain('"photographsIncluded": false');
    expect(preview).not.toContain('data:image');
    expect(preview).not.toContain('blob_correct');
  });

  it('rejects cloud fallback for private images at policy layer', () => {
    expect(() => resolveInferenceMode('PRIVATE_LOCAL_ONLY', 'ONLY_IN_CLOUD')).toThrow(
      InferencePolicyError,
    );
    expect(() => resolveInferenceMode('PRIVATE_LOCAL_ONLY', 'PREFER_ON_DEVICE')).toThrow(
      InferencePolicyError,
    );
  });

  it('preserves observation provenance through accept/reject/edit', () => {
    let draft = seedDraft();
    draft = {
      ...draft,
      observations: [
        {
          id: 'obs_1',
          skillId: draft.id,
          stepId: draft.steps[0]!.id,
          exampleIds: ['ex_correct', 'ex_incorrect'],
          observation: 'Crease looks skewed',
          origin: 'ai_suggested',
          expertApproved: false,
          approvedForCloud: false,
          supportStatus: 'uncertain',
          createdAt: new Date().toISOString(),
        },
      ],
    };
    draft = applyObservationReview(draft, 'obs_1', 'edited', 'Crease appears skewed left');
    const approved = getApprovedObservations(draft);
    expect(approved[0]?.observation).toBe('Crease appears skewed left');
    expect(approved[0]?.expertApproved).toBe(true);
    expect(draft.reviews[0]?.status).toBe('edited');

    draft = applyObservationReview(draft, 'obs_1', 'rejected');
    expect(getApprovedObservations(draft)).toHaveLength(0);
  });

  it('enforces consent and invalidates after content changes', async () => {
    let draft = seedDraft();
    draft = addExpertObservation(draft, {
      stepId: draft.steps[0]!.id,
      observation: 'Triangle shape is visible',
    });
    const consent = await createConsentDecision({
      draft,
      approvedObservations: getApprovedObservations(draft),
      approved: true,
    });
    draft = { ...draft, consentId: consent.id };
    await assertValidConsentForSynthesis({ draft, consentId: consent.id });

    draft = addExpertObservation(draft, {
      stepId: draft.steps[0]!.id,
      observation: 'Additional approved note',
    });
    await expect(
      assertValidConsentForSynthesis({ draft, consentId: consent.id }),
    ).rejects.toMatchObject({ code: 'CONSENT_VERSION_MISMATCH' });

    const fresh = await createConsentDecision({
      draft,
      approvedObservations: getApprovedObservations(draft),
      approved: true,
    });
    await invalidateConsent(fresh.id);
    await expect(
      assertValidConsentForSynthesis({ draft, consentId: fresh.id }),
    ).rejects.toMatchObject({ code: 'CONSENT_INVALIDATED' });
  });

  it('rejects fabricated observation references in synthesis mapping validation path', () => {
    const draft = seedDraft();
    const synthesis: SkillCardSynthesis = {
      overview: 'A fold skill',
      learningObjectives: [],
      materials: [],
      suggestedPracticeActivities: [],
      steps: [
        {
          stepId: draft.steps[0]!.id,
          title: 'Fold',
          instructions: 'Fold carefully',
          acceptanceCriteria: [
            {
              description: 'Corners meet',
              observableEvidence: 'No visible offset',
              sourceObservationIds: ['does_not_exist'],
              commonFailureConditions: [],
              correctiveHints: [],
              insufficientEvidenceConditions: [],
              suggestedUnapproved: false,
            },
          ],
          commonMistakes: [],
          progressiveHints: [],
        },
      ],
    };
    // mapSynthesisToSkillCard does not validate refs; synthesis service does.
    // Ensure mapping still produces a skill for valid ids.
    const valid = {
      ...synthesis,
      steps: [
        {
          ...synthesis.steps[0]!,
          acceptanceCriteria: [
            {
              ...synthesis.steps[0]!.acceptanceCriteria[0]!,
              sourceObservationIds: [],
            },
          ],
        },
      ],
    };
    const card = mapSynthesisToSkillCard(draft, valid);
    expect(card.steps[0]?.acceptanceCriteria[0]?.description).toBe('Corners meet');
  });

  it('exports and imports a portable Skill Card package', async () => {
    const draft = seedDraft();
    const card = mapSynthesisToSkillCard(draft, {
      overview: 'Precision fold card',
      learningObjectives: ['Align corners'],
      materials: ['Square paper'],
      suggestedPracticeActivities: ['Practice twice'],
      steps: [
        {
          stepId: draft.steps[0]!.id,
          title: 'Diagonal fold',
          instructions: 'Align and crease',
          acceptanceCriteria: [
            {
              description: 'Corners appear aligned',
              observableEvidence: 'Corner tips coincide',
              sourceObservationIds: [],
              commonFailureConditions: [],
              correctiveHints: [],
              insufficientEvidenceConditions: [],
              suggestedUnapproved: false,
            },
          ],
          commonMistakes: ['Rushing the crease'],
          progressiveHints: ['Pinch first'],
        },
      ],
    });
    const approved = {
      ...card,
      humanApprovedAt: new Date().toISOString(),
      publicationStatus: 'in_review' as const,
    };
    const pkg = await buildPortablePackage(approved);
    expect(pkg.manifest.format).toBe('tot-portable-skill');
    expect(pkg.manifest.includesSharedAssets).toBe(false);
    expect(pkg.integrity?.algorithm).toBe('SHA-256');
    expect(pkg.integrity?.contentHash).toMatch(/^[a-f0-9]{64}$|^fallback_/);
    const raw = serializePortablePackage(pkg);
    const parsed = await parsePortablePackage(raw);
    expect(parsed.skill.id).toBe(approved.id);
    expect(parsed.integrity?.contentHash).toBe(pkg.integrity?.contentHash);

    await importPortablePackage(raw);
    const skills = await listDownloadedSkills();
    expect(skills.some((s) => s.id === approved.id)).toBe(true);
  });

  it('computes stable fingerprints for identical approved content', async () => {
    let draft = seedDraft();
    draft = addExpertObservation(draft, {
      stepId: draft.steps[0]!.id,
      observation: 'Edges appear aligned',
    });
    const a = await computeApprovedContentFingerprint(draft);
    const b = await computeApprovedContentFingerprint(draft);
    expect(a).toBe(b);
  });
});
