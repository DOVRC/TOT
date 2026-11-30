import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addExpertObservation,
  autosaveDraft,
  createConsentDecision,
  createEmptyDraft,
  getApprovedObservations,
  synthesizeSkillCard,
  upsertStep,
} from '../../src/services/master';
import { clearLocalProductData } from '../../src/services/persistence/db';
import { runFirebaseInference } from '../../src/services/inference/firebase-adapter';
import { InferencePolicyError, InferenceRuntimeError } from '../../src/services/inference/types';

vi.mock('../../src/services/inference/firebase-adapter', () => ({
  runFirebaseInference: vi.fn(),
}));

const mockedInference = vi.mocked(runFirebaseInference);

describe('Skill Card synthesis consent and validation', () => {
  beforeEach(async () => {
    await clearLocalProductData();
    mockedInference.mockReset();
  });

  it('blocks synthesis without consent', async () => {
    let draft = createEmptyDraft({ title: 'Fold', category: 'origami', description: 'd' });
    draft = upsertStep(draft, {
      ...draft.steps[0]!,
      title: 'Step',
      instructions: 'Do it',
    });
    draft = addExpertObservation(draft, {
      stepId: draft.steps[0]!.id,
      observation: 'Corners meet',
    });
    await expect(synthesizeSkillCard(draft, '')).rejects.toBeInstanceOf(InferencePolicyError);
  });

  it('runs ONLY_IN_CLOUD synthesis after consent and rejects fabricated observation ids', async () => {
    let draft = createEmptyDraft({ title: 'Fold', category: 'origami', description: 'd' });
    draft = upsertStep(draft, {
      ...draft.steps[0]!,
      title: 'Step',
      instructions: 'Do it',
    });
    draft = addExpertObservation(draft, {
      stepId: draft.steps[0]!.id,
      observation: 'Corners meet',
    });
    draft = await autosaveDraft(draft);
    const approved = getApprovedObservations(draft);
    const consent = await createConsentDecision({
      draft,
      approvedObservations: approved,
      approved: true,
    });
    draft = { ...draft, consentId: consent.id };

    mockedInference.mockResolvedValueOnce({
      data: JSON.stringify({
        overview: 'Overview',
        learningObjectives: ['Align'],
        materials: ['Paper'],
        suggestedPracticeActivities: [],
        steps: [
          {
            stepId: draft.steps[0]!.id,
            title: 'Step',
            instructions: 'Do it',
            acceptanceCriteria: [
              {
                description: 'Corners meet',
                observableEvidence: 'No offset',
                sourceObservationIds: ['fabricated_obs'],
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
      }),
      requestedMode: 'ONLY_IN_CLOUD',
      actualSource: 'IN_CLOUD',
      latencyMs: 12,
      classification: 'APPROVED_FOR_CLOUD',
      operation: 'master.skill_card_cloud_synthesis',
    });

    await expect(synthesizeSkillCard(draft, consent.id)).rejects.toBeInstanceOf(
      InferenceRuntimeError,
    );
    expect(mockedInference).toHaveBeenCalledWith(
      expect.objectContaining({
        classification: 'APPROVED_FOR_CLOUD',
        requestedMode: 'ONLY_IN_CLOUD',
        kind: 'text',
      }),
      'ONLY_IN_CLOUD',
      expect.anything(),
    );
  });

  it('accepts valid structured synthesis and marks suggested criteria unapproved', async () => {
    let draft = createEmptyDraft({ title: 'Fold', category: 'origami', description: 'd' });
    draft = upsertStep(draft, {
      ...draft.steps[0]!,
      title: 'Step',
      instructions: 'Do it',
    });
    draft = addExpertObservation(draft, {
      stepId: draft.steps[0]!.id,
      observation: 'Corners meet',
    });
    const obsId = getApprovedObservations(draft)[0]!.id;
    draft = await autosaveDraft(draft);
    const consent = await createConsentDecision({
      draft,
      approvedObservations: getApprovedObservations(draft),
      approved: true,
    });
    draft = { ...draft, consentId: consent.id };

    mockedInference.mockResolvedValueOnce({
      data: JSON.stringify({
        overview: 'Overview text',
        learningObjectives: ['Align corners'],
        materials: ['Paper'],
        suggestedPracticeActivities: ['Practice slowly'],
        steps: [
          {
            stepId: draft.steps[0]!.id,
            title: 'Step',
            instructions: 'Do it carefully',
            acceptanceCriteria: [
              {
                description: 'Corners meet',
                observableEvidence: 'No offset',
                sourceObservationIds: [obsId],
                commonFailureConditions: ['Misalignment'],
                correctiveHints: ['Pinch first'],
                insufficientEvidenceConditions: ['Too dark'],
                suggestedUnapproved: false,
              },
              {
                description: 'Invented extra criterion',
                observableEvidence: 'Guess',
                sourceObservationIds: [],
                commonFailureConditions: [],
                correctiveHints: [],
                insufficientEvidenceConditions: [],
                suggestedUnapproved: true,
              },
            ],
            commonMistakes: ['Rushing'],
            progressiveHints: ['Slow down'],
          },
        ],
      }),
      requestedMode: 'ONLY_IN_CLOUD',
      actualSource: 'IN_CLOUD',
      latencyMs: 40,
      classification: 'APPROVED_FOR_CLOUD',
      operation: 'master.skill_card_cloud_synthesis',
    });

    const result = await synthesizeSkillCard(draft, consent.id);
    expect(result.validationStatus).toBe('passed');
    expect(result.privateDataLeftDevice).toBe(false);
    expect(result.card.steps[0]?.acceptanceCriteria[0]?.expertApproved).toBe(true);
    expect(result.card.steps[0]?.acceptanceCriteria[1]?.expertApproved).toBe(false);
  });
});
