import type {
  AcceptanceCriterion,
  ExpertObservation,
  ObservationReview,
  SkillDraft,
} from '../../domain/schemas';
import { createId } from './ids';
import { bumpContentVersion } from './drafts';

export function applyObservationReview(
  draft: SkillDraft,
  observationId: string,
  status: ObservationReview['status'],
  editedText?: string,
  reviewerNote?: string,
): SkillDraft {
  const observation = draft.observations.find((o) => o.id === observationId);
  if (!observation) {
    throw new Error('OBSERVATION_NOT_FOUND');
  }

  const review: ObservationReview = {
    observationId,
    status,
    editedText,
    reviewerNote,
    reviewedAt: new Date().toISOString(),
  };

  const reviews = [
    ...draft.reviews.filter((r) => r.observationId !== observationId),
    review,
  ];

  const observations = draft.observations.map((o) => {
    if (o.id !== observationId) return o;
    if (status === 'accepted' || status === 'edited') {
      return {
        ...o,
        observation: status === 'edited' && editedText ? editedText : o.observation,
        expertApproved: true,
        approvedForCloud: false,
      };
    }
    if (status === 'rejected' || status === 'visually_unverifiable') {
      return { ...o, expertApproved: false, approvedForCloud: false };
    }
    return o;
  });

  let candidateCriteria = draft.candidateCriteria;
  if ((status === 'accepted' || status === 'edited') && observation.candidateAcceptanceCriterion) {
    const exists = candidateCriteria.some(
      (c) => c.description === observation.candidateAcceptanceCriterion,
    );
    if (!exists) {
      const criterion: AcceptanceCriterion = {
        id: createId('crit'),
        description: observation.candidateAcceptanceCriterion,
        observableEvidence: editedText ?? observation.observation,
        sourceObservationIds: [observationId],
        stepId: observation.stepId,
        commonFailureConditions: [],
        correctiveHints: [],
        expertApproved: true,
        supportStatus: observation.supportStatus,
        insufficientEvidenceConditions: observation.additionalEvidenceNeeded
          ? [observation.additionalEvidenceNeeded]
          : [],
        unverifiable: false,
      };
      candidateCriteria = [...candidateCriteria, criterion];
    }
  }

  return bumpContentVersion({
    ...draft,
    observations,
    reviews,
    candidateCriteria,
    consentId: undefined,
  });
}

export function addExpertObservation(
  draft: SkillDraft,
  input: {
    stepId: string;
    observation: string;
    exampleIds?: string[];
    candidateAcceptanceCriterion?: string;
  },
): SkillDraft {
  const obs: ExpertObservation = {
    id: createId('obs'),
    skillId: draft.id,
    stepId: input.stepId,
    exampleIds: input.exampleIds ?? [],
    observation: input.observation,
    candidateAcceptanceCriterion: input.candidateAcceptanceCriterion,
    supportStatus: 'supported',
    origin: 'expert_authored',
    expertApproved: true,
    approvedForCloud: false,
    createdAt: new Date().toISOString(),
  };

  return bumpContentVersion({
    ...draft,
    observations: [...draft.observations, obs],
    reviews: [
      ...draft.reviews,
      {
        observationId: obs.id,
        status: 'accepted',
        reviewedAt: new Date().toISOString(),
        reviewerNote: 'Expert-authored',
      },
    ],
    consentId: undefined,
  });
}

export function observationProvenanceLabel(observation: ExpertObservation, draft: SkillDraft): string {
  const review = draft.reviews.find((r) => r.observationId === observation.id);
  if (observation.origin === 'expert_authored') return 'Expert-authored';
  if (!review || review.status === 'unreviewed') return 'AI suggestion — unreviewed';
  if (review.status === 'accepted') return 'AI suggestion — expert accepted';
  if (review.status === 'edited') return 'AI suggestion — expert edited';
  if (review.status === 'rejected') return 'AI suggestion — rejected';
  if (review.status === 'visually_unverifiable') return 'Marked visually unverifiable';
  return 'Unreviewed';
}
