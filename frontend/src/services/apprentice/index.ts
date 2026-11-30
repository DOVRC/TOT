export {
  APPRENTICE_ASSESSMENT_OPERATION,
  runPrivateCriterionAssessment,
  storePracticePhotograph,
} from './assessment';
export {
  compareAttempts,
  countPriorNeedsWorkAttempts,
  criterionCorrectionsForFailures,
  deletePracticePhotograph,
  isMandatoryCriterionComplete,
  listAttemptHistory,
  recordManualPracticeAssessment,
  selectProgressiveHints,
  type AttemptComparison,
  type AttemptHistoryEntry,
  type CriterionDelta,
} from './learning';
export {
  applyEvidenceInvariants,
  buildEvidenceFirstPrompt,
  type NormalizedCriterionRow,
} from './evidence';
