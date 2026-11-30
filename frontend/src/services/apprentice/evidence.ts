import type {
  AcceptanceCriterion,
  CriterionAssessmentStatus,
  EvidenceAvailability,
  PrivateCriterionAssessmentModel,
} from '../../domain/schemas';

export type NormalizedCriterionRow = {
  criterionId: string;
  observation: string;
  status: CriterionAssessmentStatus;
  met: boolean | null;
  evidenceAvailability: EvidenceAvailability;
  featureVisible: boolean;
  evidenceSufficient: boolean;
  supportingObservation: string;
  evaluable: boolean;
  invariantAdjusted: boolean;
};

const WEAK_OBSERVATION = /^(looks?\s+correct|seems?\s+ok|appears?\s+fine|good|correct)\.?$/i;

function statusToMet(status: CriterionAssessmentStatus): boolean | null {
  if (status === 'SATISFIED') return true;
  if (status === 'NOT_SATISFIED') return false;
  return null;
}

/**
 * Deterministic post-model invariants. Prefer abstention over unsupported success.
 * Does not invent photographic evidence — only downgrades unsafe statuses.
 */
export function applyEvidenceInvariants(
  row: PrivateCriterionAssessmentModel['criteria'][number],
  criterion: AcceptanceCriterion | undefined,
): NormalizedCriterionRow {
  let status = row.status;
  const evidenceAvailability = row.evidenceAvailability;
  const featureVisible = row.featureVisible;
  let evidenceSufficient = row.evidenceSufficient;
  let evaluable = row.evaluable;
  let supportingObservation = row.supportingObservation.trim();
  const observation = row.observation.trim();
  let invariantAdjusted = false;

  const mandatory = criterion?.mandatory !== false && !criterion?.unverifiable;

  if (!supportingObservation) {
    supportingObservation = observation || 'No concrete visual observation provided.';
    invariantAdjusted = true;
  }

  if (WEAK_OBSERVATION.test(supportingObservation) || WEAK_OBSERVATION.test(observation)) {
    evidenceSufficient = false;
    if (status === 'SATISFIED') {
      status = 'INSUFFICIENT_EVIDENCE';
      invariantAdjusted = true;
    }
  }

  if (
    evidenceAvailability === 'OBSCURED' ||
    evidenceAvailability === 'NOT_OBSERVABLE' ||
    !featureVisible ||
    !evidenceSufficient ||
    !evaluable
  ) {
    if (status === 'SATISFIED') {
      status = 'INSUFFICIENT_EVIDENCE';
      invariantAdjusted = true;
    }
    if (mandatory && status === 'NOT_APPLICABLE') {
      status = 'INSUFFICIENT_EVIDENCE';
      invariantAdjusted = true;
    }
    evidenceSufficient = false;
    evaluable = false;
  }

  // PARTIAL + model already marked evidenceSufficient=false → abstain.
  // PARTIAL alone no longer forces abstention (ITERATION_006 calibration against over-abstention).
  if (
    evidenceAvailability === 'PARTIAL' &&
    status === 'SATISFIED' &&
    mandatory &&
    !row.evidenceSufficient
  ) {
    status = 'INSUFFICIENT_EVIDENCE';
    invariantAdjusted = true;
    evidenceSufficient = false;
  }

  if (criterion?.unverifiable && status === 'SATISFIED') {
    status = 'NOT_APPLICABLE';
    invariantAdjusted = true;
  }

  return {
    criterionId: row.criterionId,
    observation,
    status,
    met: statusToMet(status),
    evidenceAvailability,
    featureVisible,
    evidenceSufficient,
    supportingObservation,
    evaluable,
    invariantAdjusted,
  };
}

export function buildEvidenceFirstPrompt(
  stepTitle: string,
  stepInstructions: string,
  criteria: AcceptanceCriterion[],
): string {
  return [
    'You assess a single still practice photograph against expert acceptance criteria.',
    'Evidence-first protocol: for EACH criterion decide visibility and evidence BEFORE status.',
    'Return compact JSON only with keys: criteria, detectedMistakes, suggestedCorrections,',
    'insufficientEvidence, caution.',
    'Each criteria item MUST include:',
    'criterionId, status, observation, evidenceAvailability, featureVisible,',
    'evidenceSufficient, supportingObservation, evaluable.',
    'evidenceAvailability MUST be exactly one of: CLEAR, PARTIAL, OBSCURED, NOT_OBSERVABLE.',
    'status MUST be exactly one of: SATISFIED, NOT_SATISFIED, INSUFFICIENT_EVIDENCE, NOT_APPLICABLE.',
    'Rules:',
    '- If the relevant feature is not clearly visible, use OBSCURED or NOT_OBSERVABLE and INSUFFICIENT_EVIDENCE.',
    '- Do not mark SATISFIED when evidenceAvailability is OBSCURED or NOT_OBSERVABLE.',
    '- PARTIAL is allowed with SATISFIED only when featureVisible=true, evidenceSufficient=true,',
    '  and supportingObservation cites the required visible features with concrete detail.',
    '- If PARTIAL and you cannot cite enough concrete evidence, set evidenceSufficient=false',
    '  and use INSUFFICIENT_EVIDENCE (do not guess SATISFIED).',
    '- supportingObservation must cite a concrete visible detail (edge, corner, crease, occlusion),',
    '  not generic phrases like "looks correct".',
    '- Do not invent motion, force, or invisible properties from a still image.',
    '- Prefer INSUFFICIENT_EVIDENCE over guessing SATISFIED when evidence is weak.',
    '- When CLEAR evidence shows a correct execution (corners meet, crease straight, triangular outline),',
    '  mark SATISFIED — do not abstain merely because the photo is synthetic or imperfectly lit.',
    '- When a required feature IS clearly visible and fails the criterion, use NOT_SATISFIED',
    '  (not INSUFFICIENT_EVIDENCE). Abstain only when the feature cannot be judged.',
    `stepTitle=${stepTitle}`,
    `stepInstructions=${stepInstructions}`,
    'criteriaJSON=',
    JSON.stringify(
      criteria.map((c) => ({
        criterionId: c.id,
        description: c.description,
        observableEvidence: c.observableEvidence,
        requiredVisibleFeatures: c.requiredVisibleFeatures ?? [],
        requiredCameraPerspective: c.requiredCameraPerspective,
        minimumRelevantCoverage: c.minimumRelevantCoverage,
        insufficientEvidenceConditions: c.insufficientEvidenceConditions,
        mandatory: c.mandatory !== false,
        unverifiable: c.unverifiable,
      })),
    ),
  ].join('\n');
}
