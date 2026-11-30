import type { ExpertObservation, Skill, SkillDraft } from '../../domain/schemas';
import { skillSchema } from '../../domain/schemas';
import { createId } from './ids';
import { getApprovedObservations } from './drafts';

/**
 * Resilience path when cloud Skill Card synthesis is unavailable (e.g. App Check 403).
 * Builds a Skill Card from expert-approved observations + draft metadata.
 * Origin is always MANUALLY_AUTHORED — never claim cloud synthesis success.
 */
export function buildManuallyAuthoredSkillCard(draft: SkillDraft): Skill {
  const approved = getApprovedObservations(draft);
  if (approved.length === 0) {
    throw new Error('Approve at least one observation before manual Skill Card finalization.');
  }

  const stamp = new Date().toISOString();
  const byStep = new Map<string, ExpertObservation[]>();
  for (const obs of approved) {
    const list = byStep.get(obs.stepId) ?? [];
    list.push(obs);
    byStep.set(obs.stepId, list);
  }

  const steps = draft.steps
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((step) => {
      const stepObs = byStep.get(step.id) ?? [];
      const criteriaFromObs = stepObs.map((o) => ({
        id: createId('ac'),
        description: o.candidateAcceptanceCriterion || o.observation,
        observableEvidence: o.evidence || o.observation,
        sourceObservationIds: [o.id],
        stepId: step.id,
        commonFailureConditions: [] as string[],
        correctiveHints: [] as string[],
        expertApproved: true,
        supportStatus:
          o.supportStatus === 'supported' ? ('supported' as const) : ('uncertain' as const),
        insufficientEvidenceConditions: o.additionalEvidenceNeeded
          ? [o.additionalEvidenceNeeded]
          : ([] as string[]),
        unverifiable: false,
      }));

      const examples = draft.examples.filter((e) => e.stepId === step.id);

      return {
        id: step.id,
        order: step.order,
        title: step.title,
        instructions: step.instructions || 'Follow the expert-approved observations for this step.',
        correctExamples: examples
          .filter((e) => e.label === 'correct')
          .map((e) => ({
            id: e.id,
            kind: 'correct' as const,
            caption: e.expertExplanation || e.expectedResult || 'Correct example (local only)',
            notes:
              'Private photograph remains local; not included in portable metadata by default.',
          })),
        incorrectExamples: examples
          .filter((e) => e.label === 'incorrect')
          .map((e) => ({
            id: e.id,
            kind: 'incorrect' as const,
            caption: e.commonMistake || e.expertExplanation || 'Incorrect example (local only)',
            notes:
              'Private photograph remains local; not included in portable metadata by default.',
          })),
        acceptanceCriteria:
          criteriaFromObs.length > 0
            ? criteriaFromObs
            : [
                {
                  id: createId('ac'),
                  description: `Complete “${step.title}” as demonstrated by approved observations.`,
                  observableEvidence: 'Expert-approved local observations for this step.',
                  sourceObservationIds: stepObs.map((o) => o.id),
                  stepId: step.id,
                  commonFailureConditions: [] as string[],
                  correctiveHints: [] as string[],
                  expertApproved: true,
                  supportStatus: 'supported' as const,
                  insufficientEvidenceConditions: [] as string[],
                  unverifiable: false,
                },
              ],
        commonMistakes: examples
          .filter((e) => e.label === 'incorrect')
          .map((e) => e.commonMistake || e.expertExplanation || '')
          .filter(Boolean),
        progressiveHints: [
          'Compare your attempt to the expert-approved observations.',
          'Recapture if critical features are not visible.',
        ],
      };
    });

  return skillSchema.parse({
    id: createId('skill'),
    schemaVersion: 1,
    contentVersion: 1,
    title: draft.meta.title || 'Untitled skill',
    description: `[MANUALLY_AUTHORED] ${
      draft.meta.description || 'Expert-assembled Skill Card without cloud synthesis.'
    } Origin: MANUALLY_AUTHORED. Not a Gemini cloud-synthesized card.`,
    category: draft.meta.category || 'uncategorized',
    difficulty: draft.meta.difficulty,
    estimatedDurationMinutes: draft.meta.estimatedDurationMinutes ?? 10,
    materials: draft.meta.materials,
    prerequisites: draft.meta.prerequisites,
    learningObjectives: draft.meta.learningObjectives.length
      ? draft.meta.learningObjectives
      : ['Demonstrate the skill using expert-approved local criteria'],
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
