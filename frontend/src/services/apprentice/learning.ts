import type {
  AcceptanceCriterion,
  CriterionAssessmentStatus,
  PracticeAttempt,
  PracticeFeedback,
  Skill,
  SkillStep,
} from '../../domain/schemas';
import { practiceFeedbackSchema, practiceAttemptSchema } from '../../domain/schemas';
import {
  deletePrivateBlob,
  getPracticeFeedback,
  listPracticeAttempts,
  savePracticeAttempt,
  savePracticeFeedback,
} from '../persistence/db';
import { createId } from '../master/ids';

const APPRENTICE_ASSESSMENT_OPERATION = 'apprentice.private_criterion_assessment' as const;

export type CriterionDelta = {
  criterionId: string;
  previous: CriterionAssessmentStatus | null;
  current: CriterionAssessmentStatus | null;
  improved: boolean;
  regressed: boolean;
  stillUnresolved: boolean;
};

export type AttemptComparison = {
  previousAttemptId: string;
  currentAttemptId: string;
  deltas: CriterionDelta[];
  resolvedCriterionIds: string[];
  unresolvedCriterionIds: string[];
  newlyInsufficientIds: string[];
};

export type AttemptHistoryEntry = {
  attempt: PracticeAttempt;
  feedback: PracticeFeedback | null;
};

function statusRank(status: CriterionAssessmentStatus | null): number {
  if (status === 'SATISFIED') return 3;
  if (status === 'NOT_APPLICABLE') return 2;
  if (status === 'NOT_SATISFIED') return 1;
  if (status === 'INSUFFICIENT_EVIDENCE') return 0;
  return -1;
}

/** Mandatory criteria are never considered complete under INSUFFICIENT_EVIDENCE. */
export function isMandatoryCriterionComplete(
  status: CriterionAssessmentStatus | null | undefined,
): boolean {
  return status === 'SATISFIED' || status === 'NOT_APPLICABLE';
}

export function selectProgressiveHints(
  step: SkillStep,
  priorNeedsWorkCount: number,
): string[] {
  const hints = step.progressiveHints;
  if (hints.length === 0) return [];
  if (priorNeedsWorkCount <= 0) return [];
  const count = Math.min(hints.length, priorNeedsWorkCount);
  return hints.slice(0, count);
}

export function criterionCorrectionsForFailures(
  step: SkillStep,
  criterionObservations: Array<{ criterionId: string; status: CriterionAssessmentStatus }>,
): string[] {
  const byId = new Map(step.acceptanceCriteria.map((c) => [c.id, c]));
  const out: string[] = [];
  for (const row of criterionObservations) {
    if (row.status !== 'NOT_SATISFIED') continue;
    const criterion = byId.get(row.criterionId);
    if (!criterion) continue;
    out.push(...criterion.correctiveHints);
  }
  return [...new Set(out)];
}

export function compareAttempts(
  previous: PracticeFeedback,
  current: PracticeFeedback,
): AttemptComparison {
  const prevMap = new Map(previous.criterionObservations.map((c) => [c.criterionId, c.status]));
  const currMap = new Map(current.criterionObservations.map((c) => [c.criterionId, c.status]));
  const ids = new Set([...prevMap.keys(), ...currMap.keys()]);
  const deltas: CriterionDelta[] = [];
  const resolvedCriterionIds: string[] = [];
  const unresolvedCriterionIds: string[] = [];
  const newlyInsufficientIds: string[] = [];

  for (const id of ids) {
    const prev = prevMap.get(id) ?? null;
    const curr = currMap.get(id) ?? null;
    const improved = statusRank(curr) > statusRank(prev);
    const regressed = statusRank(curr) < statusRank(prev);
    const stillUnresolved = !isMandatoryCriterionComplete(curr);
    deltas.push({
      criterionId: id,
      previous: prev,
      current: curr,
      improved,
      regressed,
      stillUnresolved,
    });
    if (!isMandatoryCriterionComplete(prev) && isMandatoryCriterionComplete(curr)) {
      resolvedCriterionIds.push(id);
    }
    if (stillUnresolved) unresolvedCriterionIds.push(id);
    if (prev !== 'INSUFFICIENT_EVIDENCE' && curr === 'INSUFFICIENT_EVIDENCE') {
      newlyInsufficientIds.push(id);
    }
  }

  return {
    previousAttemptId: previous.attemptId,
    currentAttemptId: current.attemptId,
    deltas,
    resolvedCriterionIds,
    unresolvedCriterionIds,
    newlyInsufficientIds,
  };
}

export async function listAttemptHistory(
  skillId: string,
  stepId?: string,
): Promise<AttemptHistoryEntry[]> {
  const attempts = await listPracticeAttempts(skillId);
  const filtered = stepId ? attempts.filter((a) => a.stepId === stepId) : attempts;
  const entries: AttemptHistoryEntry[] = [];
  for (const attempt of filtered) {
    const feedback = (await getPracticeFeedback(attempt.id)) ?? null;
    entries.push({ attempt, feedback });
  }
  return entries;
}

export async function countPriorNeedsWorkAttempts(
  skillId: string,
  stepId: string,
): Promise<number> {
  const history = await listAttemptHistory(skillId, stepId);
  return history.filter(
    (e) => e.feedback?.overallStatus === 'needs_work' || e.feedback?.overallStatus === 'abstain',
  ).length;
}

export async function deletePracticePhotograph(localPhotoKey: string): Promise<void> {
  await deletePrivateBlob(localPhotoKey);
}

/**
 * Manual practice mode — learner self-marks criteria without invoking Firebase AI Logic.
 * Explicitly labeled; never reports ON_DEVICE inference success.
 */
export async function recordManualPracticeAssessment(params: {
  skill: Skill;
  step: SkillStep;
  localPhotoKey: string;
  mimeType?: 'image/jpeg' | 'image/png';
  byteLength?: number;
  marks: Array<{ criterionId: string; status: CriterionAssessmentStatus; observation: string }>;
}): Promise<{ attempt: PracticeAttempt; feedback: PracticeFeedback }> {
  const approved = params.step.acceptanceCriteria.filter((c) => c.expertApproved && !c.unverifiable);
  const allowed = new Set(approved.map((c) => c.id));
  for (const mark of params.marks) {
    if (!allowed.has(mark.criterionId)) {
      throw new Error(`Unknown criterionId for manual practice: ${mark.criterionId}`);
    }
  }

  const byId = new Map(params.marks.map((m) => [m.criterionId, m]));
  const criterionObservations = approved.map((c: AcceptanceCriterion) => {
    const mark = byId.get(c.id);
    if (!mark) {
      return {
        criterionId: c.id,
        observation: 'Learner did not mark this criterion; treating as insufficient evidence.',
        status: 'INSUFFICIENT_EVIDENCE' as const,
        met: null,
      };
    }
    return {
      criterionId: mark.criterionId,
      observation: `[MANUAL] ${mark.observation}`,
      status: mark.status,
      met:
        mark.status === 'SATISFIED' ? true : mark.status === 'NOT_SATISFIED' ? false : null,
    };
  });

  const insufficientEvidence = criterionObservations.some(
    (c) => c.status === 'INSUFFICIENT_EVIDENCE',
  );
  const prior = await countPriorNeedsWorkAttempts(params.skill.id, params.step.id);
  const hints = selectProgressiveHints(params.step, prior + 1);

  let overallStatus: PracticeFeedback['overallStatus'] = 'abstain';
  if (insufficientEvidence) overallStatus = 'abstain';
  else if (
    criterionObservations.every((c) => c.status === 'SATISFIED' || c.status === 'NOT_APPLICABLE')
  ) {
    overallStatus = 'pass';
  } else if (criterionObservations.some((c) => c.status === 'NOT_SATISFIED')) {
    overallStatus = 'needs_work';
  }

  const attempt = practiceAttemptSchema.parse({
    id: createId('attempt'),
    skillId: params.skill.id,
    stepId: params.step.id,
    localPhotoKey: params.localPhotoKey,
    mimeType: params.mimeType,
    byteLength: params.byteLength,
    createdAt: new Date().toISOString(),
    synced: false as const,
  });

  const feedback = practiceFeedbackSchema.parse({
    attemptId: attempt.id,
    skillId: params.skill.id,
    stepId: params.step.id,
    operation: APPRENTICE_ASSESSMENT_OPERATION,
    criterionObservations,
    detectedMistakes: criterionObservations
      .filter((c) => c.status === 'NOT_SATISFIED')
      .map((c) => c.observation),
    suggestedCorrections: criterionCorrectionsForFailures(params.step, criterionObservations),
    progressiveHintsShown: hints,
    insufficientEvidence,
    overallStatus,
    // Manual mode must not claim on-device model success.
    inferenceSource: 'UNKNOWN',
    requestedMode: 'ONLY_ON_DEVICE',
    classification: 'PRIVATE_LOCAL_ONLY',
    privateDataLeftDevice: false,
    latencyMs: 0,
    createdAt: new Date().toISOString(),
  });

  await savePracticeAttempt(attempt);
  await savePracticeFeedback(feedback);
  return { attempt, feedback };
}
