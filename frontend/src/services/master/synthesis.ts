import {
  skillCardSynthesisSchema,
  skillSchema,
  type ExpertObservation,
  type InferenceSource,
  type Skill,
  type SkillCardSynthesis,
  type SkillDraft,
} from '../../domain/schemas';
import { executeInference, type InferenceExecutionOptions } from '../inference';
import { InferencePolicyError, InferenceRuntimeError } from '../inference/types';
import { assertValidConsentForSynthesis, buildCloudPayloadPreview } from './consent';
import { getApprovedObservations } from './drafts';
import { createId } from './ids';

export const SYNTHESIS_OPERATION = 'master.skill_card_cloud_synthesis';

export interface SynthesisResult {
  card: Skill;
  synthesis: SkillCardSynthesis;
  requestedMode: 'ONLY_IN_CLOUD';
  actualSource: InferenceSource;
  latencyMs: number;
  privateDataLeftDevice: false;
  humanAuthorizationRequired: true;
  validationStatus: 'passed';
}

function parseJsonObject(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new InferenceRuntimeError(
      'MALFORMED_STRUCTURED_OUTPUT',
      'Model returned non-JSON structured output.',
    );
  }
}

function buildSynthesisPrompt(draft: SkillDraft, approved: ExpertObservation[]): string {
  const payload = buildCloudPayloadPreview(draft, approved);
  return [
    'Synthesize a portable Skill Card from expert-approved structured observations.',
    'Return compact JSON with keys: overview, learningObjectives, materials, steps, suggestedPracticeActivities.',
    'Each step must include stepId (must match an input step id), title, instructions,',
    'acceptanceCriteria, commonMistakes, progressiveHints.',
    'Each acceptanceCriteria item may include suggestedUnapproved=true for newly invented criteria.',
    'Do not invent expert-approved criteria unsupported by approved observations.',
    'Never reference private photographs. Input contains no images.',
    'Input JSON:',
    payload,
  ].join('\n');
}

function validateSynthesisReferences(
  draft: SkillDraft,
  synthesis: SkillCardSynthesis,
  approved: ExpertObservation[],
): void {
  const stepIds = new Set(draft.steps.map((s) => s.id));
  const observationIds = new Set(approved.map((o) => o.id));

  for (const step of synthesis.steps) {
    if (!stepIds.has(step.stepId)) {
      throw new InferenceRuntimeError(
        'FABRICATED_STEP_REFERENCE',
        `Synthesis referenced nonexistent step ${step.stepId}`,
      );
    }
    for (const criterion of step.acceptanceCriteria) {
      for (const obsId of criterion.sourceObservationIds) {
        if (!observationIds.has(obsId)) {
          throw new InferenceRuntimeError(
            'FABRICATED_OBSERVATION_REFERENCE',
            `Synthesis referenced nonexistent observation ${obsId}`,
          );
        }
      }
    }
  }
}

export function mapSynthesisToSkillCard(
  draft: SkillDraft,
  synthesis: SkillCardSynthesis,
): Skill {
  const stamp = new Date().toISOString();
  const steps = synthesis.steps
    .map((step, index) => {
      const draftStep = draft.steps.find((s) => s.id === step.stepId);
      const examplesForStep = draft.examples.filter((e) => e.stepId === step.stepId);
      return {
        id: step.stepId,
        order: draftStep?.order ?? index,
        title: step.title,
        instructions: step.instructions,
        correctExamples: examplesForStep
          .filter((e) => e.label === 'correct')
          .map((e) => ({
            id: e.id,
            kind: 'correct' as const,
            caption: e.expertExplanation || e.expectedResult || 'Correct example (local asset)',
            localAssetKey: undefined,
            notes: 'Private photograph retained only in local draft; not packaged by default.',
          })),
        incorrectExamples: examplesForStep
          .filter((e) => e.label === 'incorrect')
          .map((e) => ({
            id: e.id,
            kind: 'incorrect' as const,
            caption: e.commonMistake || e.expertExplanation || 'Incorrect example (local asset)',
            localAssetKey: undefined,
            notes: 'Private photograph retained only in local draft; not packaged by default.',
          })),
        acceptanceCriteria: step.acceptanceCriteria.map((c) => ({
          id: createId('ac'),
          description: c.description,
          observableEvidence: c.observableEvidence,
          sourceObservationIds: c.sourceObservationIds,
          stepId: step.stepId,
          commonFailureConditions: c.commonFailureConditions,
          correctiveHints: c.correctiveHints,
          expertApproved: !c.suggestedUnapproved,
          supportStatus: c.suggestedUnapproved ? ('uncertain' as const) : ('supported' as const),
          insufficientEvidenceConditions: c.insufficientEvidenceConditions,
          unverifiable: false,
        })),
        commonMistakes: step.commonMistakes,
        progressiveHints: step.progressiveHints,
      };
    })
    .sort((a, b) => a.order - b.order);

  return skillSchema.parse({
    id: createId('skill'),
    schemaVersion: 1,
    contentVersion: 1,
    title: draft.meta.title || 'Untitled skill',
    description: synthesis.overview || draft.meta.description || 'Skill Card draft',
    category: draft.meta.category || 'uncategorized',
    difficulty: draft.meta.difficulty,
    estimatedDurationMinutes: draft.meta.estimatedDurationMinutes ?? 10,
    materials: synthesis.materials.length ? synthesis.materials : draft.meta.materials,
    prerequisites: draft.meta.prerequisites,
    learningObjectives: synthesis.learningObjectives.length
      ? synthesis.learningObjectives
      : draft.meta.learningObjectives,
    intendedAudience: draft.meta.intendedAudience,
    authorId: 'local-expert',
    visibility: 'private',
    publicationStatus: 'draft',
    steps,
    createdAt: stamp,
    updatedAt: stamp,
    originDraftId: draft.id,
    remotePublished: false,
  });
}

export async function synthesizeSkillCard(
  draft: SkillDraft,
  consentId: string,
  options: InferenceExecutionOptions = {},
): Promise<SynthesisResult> {
  if (!consentId) {
    throw new InferencePolicyError('CONSENT_MISSING', 'Consent id required for cloud synthesis.');
  }

  await assertValidConsentForSynthesis({ draft, consentId });
  const approved = getApprovedObservations(draft);
  if (approved.length === 0) {
    throw new InferencePolicyError(
      'NO_APPROVED_OBSERVATIONS',
      'Approve at least one observation before cloud synthesis.',
    );
  }

  // Service-layer guarantee: synthesis prompt contains no image payloads.
  const prompt = buildSynthesisPrompt(draft, approved);
  if (prompt.includes('data:image') || prompt.includes('inlineData')) {
    throw new InferencePolicyError(
      'PRIVATE_IMAGE_IN_CLOUD_PAYLOAD',
      'Refusing cloud synthesis because a private image payload was detected.',
    );
  }

  const result = await executeInference(
    {
      kind: 'text',
      operation: SYNTHESIS_OPERATION,
      classification: 'APPROVED_FOR_CLOUD',
      requestedMode: 'ONLY_IN_CLOUD',
      prompt,
    },
    options,
  );

  const parsed = skillCardSynthesisSchema.safeParse(parseJsonObject(result.data));
  if (!parsed.success) {
    throw new InferenceRuntimeError('STRUCTURED_OUTPUT_VALIDATION_FAILED', parsed.error.message);
  }

  validateSynthesisReferences(draft, parsed.data, approved);
  const card = mapSynthesisToSkillCard(draft, parsed.data);

  return {
    card,
    synthesis: parsed.data,
    requestedMode: 'ONLY_IN_CLOUD',
    actualSource: result.actualSource,
    latencyMs: result.latencyMs,
    privateDataLeftDevice: false,
    humanAuthorizationRequired: true,
    validationStatus: 'passed',
  };
}
