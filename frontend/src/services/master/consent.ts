import {
  consentDecisionSchema,
  type ConsentDecision,
  type ExpertObservation,
  type SkillDraft,
} from '../../domain/schemas';
import { getConsentDecision, saveConsentDecision } from '../persistence/db';
import { createId, sha256Hex } from './ids';
import { InferencePolicyError } from '../inference/types';

export function buildCloudPayloadPreview(
  draft: SkillDraft,
  approvedObservations: ExpertObservation[],
): string {
  const payload = {
    draftId: draft.id,
    contentVersion: draft.contentVersion,
    skill: {
      title: draft.meta.title,
      category: draft.meta.category,
      description: draft.meta.description,
      intendedAudience: draft.meta.intendedAudience,
      difficulty: draft.meta.difficulty,
      materials: draft.meta.materials,
      prerequisites: draft.meta.prerequisites,
      estimatedDurationMinutes: draft.meta.estimatedDurationMinutes,
      learningObjectives: draft.meta.learningObjectives,
    },
    steps: draft.steps.map((s) => ({
      id: s.id,
      order: s.order,
      title: s.title,
      instructions: s.instructions,
      commonMistakes: s.commonMistakes,
      expectedResults: s.expectedResults,
    })),
    approvedObservations: approvedObservations.map((o) => ({
      id: o.id,
      stepId: o.stepId,
      observation: o.observation,
      contrastNote: o.contrastNote,
      evidence: o.evidence,
      supportStatus: o.supportStatus,
      candidateAcceptanceCriterion: o.candidateAcceptanceCriterion,
      exampleIds: o.exampleIds,
    })),
    candidateCriteria: draft.candidateCriteria
      .filter((c) => c.expertApproved)
      .map((c) => ({
        id: c.id,
        description: c.description,
        observableEvidence: c.observableEvidence,
        sourceObservationIds: c.sourceObservationIds,
        stepId: c.stepId,
      })),
    photographsIncluded: false,
  };
  return JSON.stringify(payload, null, 2);
}

export async function computeApprovedContentFingerprint(draft: SkillDraft): Promise<string> {
  const acceptedIds = new Set(
    draft.reviews
      .filter((r) => r.status === 'accepted' || r.status === 'edited')
      .map((r) => r.observationId),
  );
  const approved = draft.observations
    .filter((o) => o.expertApproved || acceptedIds.has(o.id))
    .map((o) => {
      const review = draft.reviews.find((r) => r.observationId === o.id);
      return {
        id: o.id,
        text: review?.editedText ?? o.observation,
        stepId: o.stepId,
        status: review?.status ?? (o.expertApproved ? 'accepted' : 'unreviewed'),
      };
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  const criteria = draft.candidateCriteria
    .filter((c) => c.expertApproved)
    .map((c) => ({ id: c.id, description: c.description, evidence: c.observableEvidence }))
    .sort((a, b) => a.id.localeCompare(b.id));

  const canonical = JSON.stringify({
    draftId: draft.id,
    contentVersion: draft.contentVersion,
    meta: draft.meta,
    steps: draft.steps,
    approved,
    criteria,
  });
  return sha256Hex(canonical);
}

export async function createConsentDecision(params: {
  draft: SkillDraft;
  approvedObservations: ExpertObservation[];
  approved: boolean;
}): Promise<ConsentDecision> {
  const fingerprint = await computeApprovedContentFingerprint(params.draft);
  const payloadPreview = buildCloudPayloadPreview(params.draft, params.approvedObservations);
  const decision = consentDecisionSchema.parse({
    id: createId('consent'),
    subject: 'skill_card_cloud_synthesis',
    draftId: params.draft.id,
    contentFingerprint: fingerprint,
    contentVersion: params.draft.contentVersion,
    classification: 'APPROVED_FOR_CLOUD',
    approvedForCloud: params.approved,
    decidedAt: new Date().toISOString(),
    summaryShownToUser:
      'Structured skill metadata and expert-approved observations only. Private photographs are excluded.',
    payloadPreview,
    invalidated: false,
  });
  await saveConsentDecision(decision);
  return decision;
}

export async function assertValidConsentForSynthesis(params: {
  draft: SkillDraft;
  consentId: string;
}): Promise<ConsentDecision> {
  const consent = await getConsentDecision(params.consentId);
  if (!consent) {
    throw new InferencePolicyError(
      'CONSENT_MISSING',
      'Cloud synthesis requires an explicit consent record.',
    );
  }
  if (!consent.approvedForCloud) {
    throw new InferencePolicyError('CONSENT_DENIED', 'Cloud synthesis was not authorized.');
  }
  if (consent.invalidated) {
    throw new InferencePolicyError(
      'CONSENT_INVALIDATED',
      'Previous consent was invalidated after content changes.',
    );
  }
  if (consent.draftId !== params.draft.id) {
    throw new InferencePolicyError('CONSENT_DRAFT_MISMATCH', 'Consent does not match this draft.');
  }
  if (consent.contentVersion !== params.draft.contentVersion) {
    throw new InferencePolicyError(
      'CONSENT_VERSION_MISMATCH',
      'Approved content changed after consent. Re-authorize before cloud synthesis.',
    );
  }
  const fingerprint = await computeApprovedContentFingerprint(params.draft);
  if (fingerprint !== consent.contentFingerprint) {
    const invalidated = { ...consent, invalidated: true };
    await saveConsentDecision(invalidated);
    throw new InferencePolicyError(
      'CONSENT_FINGERPRINT_MISMATCH',
      'Approved content changed after consent. Re-authorize before cloud synthesis.',
    );
  }
  return consent;
}

export async function invalidateConsent(consentId: string): Promise<void> {
  const consent = await getConsentDecision(consentId);
  if (!consent) return;
  await saveConsentDecision({ ...consent, invalidated: true });
}
