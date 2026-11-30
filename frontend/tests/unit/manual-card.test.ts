import { describe, expect, it } from 'vitest';
import { buildManuallyAuthoredSkillCard } from '../../src/services/master/manual-card';
import type { SkillDraft } from '../../src/domain/schemas';

function draftWithApprovedObservation(): SkillDraft {
  const now = new Date().toISOString();
  return {
    id: 'draft-1',
    schemaVersion: 1,
    contentVersion: 1,
    stage: 'synthesize',
    meta: {
      id: 'draft-1',
      title: 'Manual fold',
      description: 'Expert draft',
      category: 'origami',
      difficulty: 'beginner',
      estimatedDurationMinutes: 5,
      materials: ['paper'],
      prerequisites: [],
      learningObjectives: ['Fold diagonally'],
      intendedAudience: 'learners',
    },
    steps: [
      {
        id: 'step-1',
        order: 1,
        title: 'Align corners',
        instructions: 'Bring corners together.',
        commonMistakes: [],
        expectedResults: [],
      },
    ],
    examples: [],
    observations: [
      {
        id: 'obs-1',
        skillId: 'draft-1',
        stepId: 'step-1',
        exampleIds: [],
        observation: 'Corners meet',
        evidence: 'Tips stacked',
        candidateAcceptanceCriterion: 'Opposite corners appear aligned',
        supportStatus: 'supported',
        origin: 'expert_authored',
        expertApproved: true,
        approvedForCloud: false,
        createdAt: now,
      },
    ],
    reviews: [
      {
        observationId: 'obs-1',
        status: 'accepted',
        reviewedAt: now,
      },
    ],
    candidateCriteria: [],
    cardHumanApproved: false,
    createdAt: now,
    updatedAt: now,
    lastAutosavedAt: now,
  };
}

describe('manual Skill Card finalization', () => {
  it('labels origin MANUALLY_AUTHORED and never claims cloud synthesis', () => {
    const card = buildManuallyAuthoredSkillCard(draftWithApprovedObservation());
    expect(card.description).toContain('MANUALLY_AUTHORED');
    expect(card.description).toContain('Not a Gemini cloud-synthesized card');
    expect(card.steps[0]?.acceptanceCriteria[0]?.description).toContain('corners');
    expect(card.remotePublished).toBe(false);
  });

  it('rejects drafts without approved observations', () => {
    const draft = draftWithApprovedObservation();
    draft.observations = draft.observations.map((o) => ({ ...o, expertApproved: false }));
    draft.reviews = [];
    expect(() => buildManuallyAuthoredSkillCard(draft)).toThrow(/Approve at least one/);
  });
});
