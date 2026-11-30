import type {
  AcceptanceCriterion,
  CriterionAssessmentStatus,
  PracticeAttempt,
  PracticeFeedback,
  Skill,
  SkillStep,
} from './schemas';

/** Minimal history row — compatible with apprentice listAttemptHistory entries. */
export type AdaptiveHistoryEntry = {
  attempt: Pick<PracticeAttempt, 'id' | 'skillId' | 'stepId' | 'createdAt'> &
    Partial<PracticeAttempt>;
  feedback: PracticeFeedback | null;
};

/**
 * Deterministic criterion-level progression.
 * Model confidence is never treated as human mastery.
 * A single successful attempt never implies mastery.
 */

export type CriterionProgressState =
  | 'NOT_ASSESSED'
  | 'INSUFFICIENT_EVIDENCE'
  | 'DEVELOPING'
  | 'CONSISTENT'
  | 'REVIEW_NEEDED';

export type CriterionProgress = {
  criterionId: string;
  description: string;
  mandatory: boolean;
  state: CriterionProgressState;
  assessedAttempts: number;
  satisfiedCount: number;
  notSatisfiedCount: number;
  insufficientCount: number;
  lastStatus: CriterionAssessmentStatus | null;
  lastAssessedAt: string | null;
  detail: string;
};

export type PracticeFocusRecommendation = {
  criterionId: string;
  description: string;
  reason: string;
  captureGuidance?: string;
  correctiveHints: string[];
  priority: number;
};

export type AdaptiveProgressReport = {
  skillId: string;
  stepId: string;
  generatedAt: string;
  criteria: CriterionProgress[];
  recommendedFocus: PracticeFocusRecommendation[];
  overallSummary: string;
  thresholds: {
    consistentMinSatisfied: number;
    consistentMaxRecentFailures: number;
    reviewNeededConsecutiveFailures: number;
  };
  disclaimer: string;
};

/** Explicit evidence thresholds — documented, not model confidence. */
export const ADAPTIVE_THRESHOLDS = {
  /** Minimum distinct satisfied assessments before "consistent". */
  consistentMinSatisfied: 2,
  /** Recent window size (most recent feedbacks) for consistency checks. */
  recentWindow: 3,
  /** Max NOT_SATISFIED in recent window allowed for "consistent". */
  consistentMaxRecentFailures: 0,
  /** Consecutive recent NOT_SATISFIED that trigger review_needed. */
  reviewNeededConsecutiveFailures: 2,
} as const;

function isMandatory(c: AcceptanceCriterion): boolean {
  return c.mandatory !== false;
}

function statusesForCriterion(
  history: AdaptiveHistoryEntry[],
  criterionId: string,
): Array<{ status: CriterionAssessmentStatus; at: string }> {
  const rows: Array<{ status: CriterionAssessmentStatus; at: string }> = [];
  // history is newest-first from listAttemptHistory
  for (const entry of history) {
    if (!entry.feedback) continue;
    const obs = entry.feedback.criterionObservations.find((o) => o.criterionId === criterionId);
    if (!obs) continue;
    rows.push({ status: obs.status, at: entry.feedback.createdAt });
  }
  return rows;
}

export function deriveCriterionProgress(
  criterion: AcceptanceCriterion,
  history: AdaptiveHistoryEntry[],
): CriterionProgress {
  const rows = statusesForCriterion(history, criterion.id);
  const mandatory = isMandatory(criterion);
  const assessedAttempts = rows.length;
  const satisfiedCount = rows.filter((r) => r.status === 'SATISFIED').length;
  const notSatisfiedCount = rows.filter((r) => r.status === 'NOT_SATISFIED').length;
  const insufficientCount = rows.filter((r) => r.status === 'INSUFFICIENT_EVIDENCE').length;
  const lastStatus = rows[0]?.status ?? null;
  const lastAssessedAt = rows[0]?.at ?? null;

  if (assessedAttempts === 0) {
    return {
      criterionId: criterion.id,
      description: criterion.description,
      mandatory,
      state: 'NOT_ASSESSED',
      assessedAttempts,
      satisfiedCount,
      notSatisfiedCount,
      insufficientCount,
      lastStatus,
      lastAssessedAt,
      detail: 'No private practice assessments recorded for this criterion yet.',
    };
  }

  const recent = rows.slice(0, ADAPTIVE_THRESHOLDS.recentWindow);
  const recentFailures = recent.filter((r) => r.status === 'NOT_SATISFIED').length;
  let consecutiveFailures = 0;
  for (const r of recent) {
    if (r.status === 'NOT_SATISFIED') consecutiveFailures += 1;
    else break;
  }

  if (consecutiveFailures >= ADAPTIVE_THRESHOLDS.reviewNeededConsecutiveFailures) {
    return {
      criterionId: criterion.id,
      description: criterion.description,
      mandatory,
      state: 'REVIEW_NEEDED',
      assessedAttempts,
      satisfiedCount,
      notSatisfiedCount,
      insufficientCount,
      lastStatus,
      lastAssessedAt,
      detail: `${consecutiveFailures} consecutive recent NOT_SATISFIED results. Review technique guidance before retrying.`,
    };
  }

  if (lastStatus === 'INSUFFICIENT_EVIDENCE' || (insufficientCount > 0 && satisfiedCount === 0 && notSatisfiedCount === 0)) {
    return {
      criterionId: criterion.id,
      description: criterion.description,
      mandatory,
      state: 'INSUFFICIENT_EVIDENCE',
      assessedAttempts,
      satisfiedCount,
      notSatisfiedCount,
      insufficientCount,
      lastStatus,
      lastAssessedAt,
      detail: 'Assessments abstained or lacked observable evidence — improve capture before judging mastery.',
    };
  }

  if (
    satisfiedCount >= ADAPTIVE_THRESHOLDS.consistentMinSatisfied &&
    recentFailures <= ADAPTIVE_THRESHOLDS.consistentMaxRecentFailures &&
    recent.some((r) => r.status === 'SATISFIED')
  ) {
    return {
      criterionId: criterion.id,
      description: criterion.description,
      mandatory,
      state: 'CONSISTENT',
      assessedAttempts,
      satisfiedCount,
      notSatisfiedCount,
      insufficientCount,
      lastStatus,
      lastAssessedAt,
      detail: `${satisfiedCount} satisfied assessment(s) with no recent failures in the last ${ADAPTIVE_THRESHOLDS.recentWindow}. Not a certification of mastery.`,
    };
  }

  return {
    criterionId: criterion.id,
    description: criterion.description,
    mandatory,
    state: 'DEVELOPING',
    assessedAttempts,
    satisfiedCount,
    notSatisfiedCount,
    insufficientCount,
    lastStatus,
    lastAssessedAt,
    detail: `Progressing: ${satisfiedCount} satisfied / ${notSatisfiedCount} not satisfied / ${insufficientCount} insufficient across ${assessedAttempts} assessment(s).`,
  };
}

function priorityFor(progress: CriterionProgress): number {
  // Higher = practice sooner
  if (progress.state === 'REVIEW_NEEDED') return 100 + (progress.mandatory ? 10 : 0);
  if (progress.state === 'INSUFFICIENT_EVIDENCE') return 80 + (progress.mandatory ? 10 : 0);
  if (progress.state === 'NOT_ASSESSED') return 70 + (progress.mandatory ? 10 : 0);
  if (progress.state === 'DEVELOPING') return 50 + progress.notSatisfiedCount * 5 + (progress.mandatory ? 10 : 0);
  return 10;
}

export function recommendPracticeFocus(
  step: SkillStep,
  criteria: CriterionProgress[],
): PracticeFocusRecommendation[] {
  const byId = new Map(step.acceptanceCriteria.map((c) => [c.id, c]));
  return criteria
    .filter((c) => c.state !== 'CONSISTENT')
    .map((c) => {
      const src = byId.get(c.criterionId);
      let reason = c.detail;
      if (c.state === 'REVIEW_NEEDED') reason = 'Repeated recent failures — revisit corrective hints.';
      if (c.state === 'INSUFFICIENT_EVIDENCE') reason = 'Missing or weak visual evidence — follow capture guidance.';
      if (c.state === 'NOT_ASSESSED') reason = 'Not yet assessed in private practice.';
      if (c.state === 'DEVELOPING') reason = 'Still developing — prioritise failed / mandatory criteria.';
      return {
        criterionId: c.criterionId,
        description: c.description,
        reason,
        captureGuidance: src?.captureGuidance || src?.requiredCameraPerspective || src?.observableEvidence,
        correctiveHints: src?.correctiveHints ?? [],
        priority: priorityFor(c),
      };
    })
    .sort((a, b) => b.priority - a.priority);
}

export function buildAdaptiveProgressReport(params: {
  skill: Skill;
  step: SkillStep;
  history: AdaptiveHistoryEntry[];
}): AdaptiveProgressReport {
  const approved = params.step.acceptanceCriteria.filter((c) => c.expertApproved && !c.unverifiable);
  const criteria = approved.map((c) => deriveCriterionProgress(c, params.history));
  const recommendedFocus = recommendPracticeFocus(params.step, criteria);

  const consistent = criteria.filter((c) => c.state === 'CONSISTENT').length;
  const review = criteria.filter((c) => c.state === 'REVIEW_NEEDED').length;
  const developing = criteria.filter((c) => c.state === 'DEVELOPING').length;
  const notAssessed = criteria.filter((c) => c.state === 'NOT_ASSESSED').length;

  let overallSummary = 'No assessable criteria on this step.';
  if (criteria.length) {
    overallSummary = `${consistent}/${criteria.length} consistent · ${developing} developing · ${review} review needed · ${notAssessed} not assessed. Based on private IndexedDB history only.`;
  }

  return {
    skillId: params.skill.id,
    stepId: params.step.id,
    generatedAt: new Date().toISOString(),
    criteria,
    recommendedFocus,
    overallSummary,
    thresholds: {
      consistentMinSatisfied: ADAPTIVE_THRESHOLDS.consistentMinSatisfied,
      consistentMaxRecentFailures: ADAPTIVE_THRESHOLDS.consistentMaxRecentFailures,
      reviewNeededConsecutiveFailures: ADAPTIVE_THRESHOLDS.reviewNeededConsecutiveFailures,
    },
    disclaimer:
      'Deterministic evidence thresholds from private practice history. Does not treat model confidence as mastery and never uploads learner attempts.',
  };
}

/** Derive capture instructions from acceptance criteria for guided evidence capture. */
export type CaptureInstruction = {
  criterionId: string;
  description: string;
  cameraAngle?: string;
  visibleLandmarks: string[];
  lighting?: string;
  framing?: string;
  occlusionAvoidance?: string;
  rawGuidance: string;
};

export function buildCaptureInstructions(step: SkillStep): CaptureInstruction[] {
  return step.acceptanceCriteria
    .filter((c) => c.expertApproved && !c.unverifiable)
    .map((c) => {
      const visibleLandmarks = c.requiredVisibleFeatures ?? [];
      const raw =
        c.captureGuidance ||
        [c.requiredCameraPerspective, c.observableEvidence, c.minimumRelevantCoverage]
          .filter(Boolean)
          .join(' · ');
      return {
        criterionId: c.id,
        description: c.description,
        cameraAngle: c.requiredCameraPerspective,
        visibleLandmarks,
        lighting: /light|glare|shadow/i.test(raw) ? extractLightingHint(raw) : undefined,
        framing: c.minimumRelevantCoverage || c.referenceScaleRequirements,
        occlusionAvoidance: /occlu|cover|block|hand/i.test(raw)
          ? 'Keep hands and tools from covering the required landmark.'
          : undefined,
        rawGuidance: raw,
      };
    });
}

function extractLightingHint(text: string): string {
  const match = text.match(/[^.!?]*(?:light|glare|shadow)[^.!?]*[.!?]?/i);
  return match?.[0]?.trim() || 'Use even lighting; avoid glare on reflective surfaces.';
}

/**
 * Deterministic local image-quality checks (NOT semantic AI evaluation).
 * Operates on browser ImageBitmap / HTMLImageElement dimensions + optional brightness sample.
 */
export type ImageQualityIssue = {
  code: string;
  severity: 'WARNING' | 'FAIL';
  message: string;
};

export type ImageQualityReport = {
  ok: boolean;
  issues: ImageQualityIssue[];
  width: number;
  height: number;
  kind: 'image_quality';
  disclaimer: string;
};

export function assessImageQualityDeterministic(params: {
  width: number;
  height: number;
  /** Optional mean luminance 0–255 from a downsampled sample. */
  meanLuminance?: number;
}): ImageQualityReport {
  const issues: ImageQualityIssue[] = [];
  const { width, height, meanLuminance } = params;

  if (width < 320 || height < 320) {
    issues.push({
      code: 'resolution_low',
      severity: 'FAIL',
      message: `Image is ${width}×${height}. Capture at least ~320×320 so landmarks remain visible.`,
    });
  } else if (width < 640 || height < 640) {
    issues.push({
      code: 'resolution_marginal',
      severity: 'WARNING',
      message: `Image is ${width}×${height}. Prefer ≥640×640 for clearer criterion landmarks.`,
    });
  }

  const ratio = width / Math.max(height, 1);
  if (ratio < 0.4 || ratio > 2.5) {
    issues.push({
      code: 'framing_extreme_aspect',
      severity: 'WARNING',
      message: 'Unusual aspect ratio — reframe so the full technique area is visible.',
    });
  }

  if (typeof meanLuminance === 'number') {
    if (meanLuminance < 35) {
      issues.push({
        code: 'lighting_too_dark',
        severity: 'FAIL',
        message: 'Image appears too dark for reliable landmark observation. Add light and retry.',
      });
    } else if (meanLuminance > 230) {
      issues.push({
        code: 'lighting_too_bright',
        severity: 'WARNING',
        message: 'Image appears overexposed/glary. Soften lighting and avoid specular reflections.',
      });
    }
  }

  return {
    ok: !issues.some((i) => i.severity === 'FAIL'),
    issues,
    width,
    height,
    kind: 'image_quality',
    disclaimer:
      'Local image-quality heuristics only — not semantic AI evaluation of the technique.',
  };
}

export async function sampleMeanLuminance(bitmap: ImageBitmap): Promise<number> {
  const canvas = document.createElement('canvas');
  const size = 32;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return 128;
  ctx.drawImage(bitmap, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;
  let sum = 0;
  let count = 0;
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;
    sum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
    count += 1;
  }
  return count ? sum / count : 128;
}

/** Convenience for PracticeFeedback arrays without full history entries. */
export function historyFromFeedbacks(
  feedbacks: PracticeFeedback[],
  attemptsById: Map<string, { id: string; skillId: string; stepId: string; createdAt: string }>,
): AdaptiveHistoryEntry[] {
  return feedbacks
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((feedback) => {
      const attempt = attemptsById.get(feedback.attemptId);
      return {
        attempt: attempt
          ? {
              id: attempt.id,
              skillId: attempt.skillId,
              stepId: attempt.stepId,
              createdAt: attempt.createdAt,
            }
          : {
              id: feedback.attemptId,
              skillId: feedback.skillId,
              stepId: feedback.stepId,
              createdAt: feedback.createdAt,
            },
        feedback,
      };
    });
}
