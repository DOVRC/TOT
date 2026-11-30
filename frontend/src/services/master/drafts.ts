import {
  skillDraftSchema,
  type ContrastiveExample,
  type DraftStep,
  type MasterStudioStage,
  type SkillDraft,
} from '../../domain/schemas';
import {
  deleteSkillDraft,
  getConsentDecision,
  getSkillDraft,
  listSkillDrafts,
  saveSkillDraft,
} from '../persistence/db';
import { createId } from './ids';
import { computeApprovedContentFingerprint } from './consent';

function nowIso(): string {
  return new Date().toISOString();
}

export function createEmptyDraft(partial?: Partial<SkillDraft['meta']>): SkillDraft {
  const stamp = nowIso();
  const id = createId('draft');
  const stepId = createId('step');
  return skillDraftSchema.parse({
    id,
    schemaVersion: 1,
    contentVersion: 1,
    stage: 'define',
    meta: {
      id,
      title: partial?.title ?? '',
      category: partial?.category ?? '',
      description: partial?.description ?? '',
      intendedAudience: partial?.intendedAudience ?? '',
      difficulty: partial?.difficulty ?? 'beginner',
      materials: partial?.materials ?? [],
      prerequisites: partial?.prerequisites ?? [],
      estimatedDurationMinutes: partial?.estimatedDurationMinutes,
      learningObjectives: partial?.learningObjectives ?? [],
    },
    steps: [
      {
        id: stepId,
        order: 0,
        title: '',
        instructions: '',
        commonMistakes: [],
        expectedResults: [],
      },
    ],
    examples: [],
    observations: [],
    reviews: [],
    candidateCriteria: [],
    cardHumanApproved: false,
    createdAt: stamp,
    updatedAt: stamp,
    lastAutosavedAt: stamp,
  });
}

export async function autosaveDraft(draft: SkillDraft): Promise<SkillDraft> {
  const stamp = nowIso();
  const next = skillDraftSchema.parse({
    ...draft,
    updatedAt: stamp,
    lastAutosavedAt: stamp,
  });
  return saveSkillDraft(next);
}

export async function loadDraft(id: string): Promise<SkillDraft | undefined> {
  return getSkillDraft(id);
}

export async function listDrafts(): Promise<SkillDraft[]> {
  return listSkillDrafts();
}

export async function removeDraft(id: string): Promise<void> {
  await deleteSkillDraft(id);
}

export function bumpContentVersion(draft: SkillDraft): SkillDraft {
  return {
    ...draft,
    contentVersion: draft.contentVersion + 1,
    updatedAt: nowIso(),
    consentId: undefined,
    cardHumanApproved: false,
  };
}

export function setDraftStage(draft: SkillDraft, stage: MasterStudioStage): SkillDraft {
  return { ...draft, stage, updatedAt: nowIso() };
}

export function updateDraftMeta(
  draft: SkillDraft,
  meta: Partial<SkillDraft['meta']>,
): SkillDraft {
  return bumpContentVersion({
    ...draft,
    meta: { ...draft.meta, ...meta, id: draft.id },
  });
}

export function reorderSteps(draft: SkillDraft, orderedIds: string[]): SkillDraft {
  const byId = new Map(draft.steps.map((s) => [s.id, s]));
  const steps: DraftStep[] = orderedIds
    .map((id, index) => {
      const step = byId.get(id);
      if (!step) return null;
      return { ...step, order: index };
    })
    .filter((s): s is DraftStep => s !== null);

  if (steps.length !== draft.steps.length) {
    throw new Error('STEP_REORDER_INVALID');
  }

  return bumpContentVersion({ ...draft, steps });
}

export function upsertStep(draft: SkillDraft, step: DraftStep): SkillDraft {
  const existing = draft.steps.findIndex((s) => s.id === step.id);
  const steps =
    existing >= 0
      ? draft.steps.map((s, i) => (i === existing ? step : s))
      : [...draft.steps, { ...step, order: draft.steps.length }];
  return bumpContentVersion({ ...draft, steps });
}

export function removeStep(draft: SkillDraft, stepId: string): SkillDraft {
  if (draft.steps.length <= 1) {
    throw new Error('AT_LEAST_ONE_STEP_REQUIRED');
  }
  const steps = draft.steps
    .filter((s) => s.id !== stepId)
    .map((s, index) => ({ ...s, order: index }));
  const examples = draft.examples.filter((e) => e.stepId !== stepId);
  return bumpContentVersion({ ...draft, steps, examples });
}

export function upsertExample(draft: SkillDraft, example: ContrastiveExample): SkillDraft {
  const existing = draft.examples.findIndex((e) => e.id === example.id);
  const examples =
    existing >= 0
      ? draft.examples.map((e, i) => (i === existing ? example : e))
      : [...draft.examples, example];
  return bumpContentVersion({ ...draft, examples });
}

export function removeExample(draft: SkillDraft, exampleId: string): SkillDraft {
  return bumpContentVersion({
    ...draft,
    examples: draft.examples.filter((e) => e.id !== exampleId),
  });
}

export function getApprovedObservations(draft: SkillDraft) {
  const acceptedIds = new Set(
    draft.reviews
      .filter((r) => r.status === 'accepted' || r.status === 'edited')
      .map((r) => r.observationId),
  );
  return draft.observations
    .filter((o) => o.expertApproved || acceptedIds.has(o.id))
    .map((o) => {
      const review = draft.reviews.find((r) => r.observationId === o.id);
      if (review?.status === 'edited' && review.editedText) {
        return { ...o, observation: review.editedText, expertApproved: true };
      }
      return { ...o, expertApproved: true };
    });
}

export async function contentChangedSinceConsent(draft: SkillDraft): Promise<boolean> {
  if (!draft.consentId) return true;
  const consent = await getConsentDecision(draft.consentId);
  if (!consent || consent.invalidated) return true;
  if (consent.contentVersion !== draft.contentVersion) return true;
  const fingerprint = await computeApprovedContentFingerprint(draft);
  return fingerprint !== consent.contentFingerprint;
}
