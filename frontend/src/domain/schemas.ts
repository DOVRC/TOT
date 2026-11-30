import { z } from 'zod';

export const dataClassificationSchema = z.enum([
  'PRIVATE_LOCAL_ONLY',
  'APPROVED_FOR_CLOUD',
  'PUBLIC',
]);

export const inferenceModeSchema = z.enum([
  'ONLY_ON_DEVICE',
  'PREFER_ON_DEVICE',
  'ONLY_IN_CLOUD',
  'PREFER_IN_CLOUD',
]);

export const inferenceSourceSchema = z.enum(['ON_DEVICE', 'IN_CLOUD', 'UNKNOWN', 'MOCK']);

export const skillVisibilitySchema = z.enum(['private', 'unlisted', 'public']);
export const skillPublicationStatusSchema = z.enum(['draft', 'in_review', 'published', 'archived']);
export const skillDifficultySchema = z.enum(['beginner', 'intermediate', 'advanced']);

export const evidenceSupportSchema = z.enum([
  'supported',
  'not_supported',
  'uncertain',
  'not_observable',
]);

export const observationOriginSchema = z.enum(['ai_suggested', 'expert_authored']);
export const observationReviewStatusSchema = z.enum([
  'unreviewed',
  'accepted',
  'edited',
  'rejected',
  'visually_unverifiable',
]);

export const masterStudioStageSchema = z.enum([
  'define',
  'capture',
  'analyze',
  'review',
  'consent',
  'synthesize',
  'card_review',
  'transfer',
]);

/**
 * On-device models often return string lists as a bare string or as objects
 * ({ text }, { criterion }, …). Coerce to string[] before strict validation.
 */
export function coerceStringList(value: unknown): string[] {
  if (value == null) return [];
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? [trimmed] : [];
  }
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item === 'string') {
      const trimmed = item.trim();
      if (trimmed) out.push(trimmed);
      continue;
    }
    if (item && typeof item === 'object') {
      const record = item as Record<string, unknown>;
      for (const key of [
        'text',
        'criterion',
        'description',
        'value',
        'name',
        'label',
        'observation',
        'note',
      ]) {
        const candidate = record[key];
        if (typeof candidate === 'string' && candidate.trim()) {
          out.push(candidate.trim());
          break;
        }
      }
    }
  }
  return out;
}

const stringListSchema = z.preprocess(coerceStringList, z.array(z.string()));

export const evidenceAvailabilitySchema = z.enum([
  'CLEAR',
  'PARTIAL',
  'OBSCURED',
  'NOT_OBSERVABLE',
]);

export const acceptanceCriterionSchema = z.object({
  id: z.string().min(1),
  description: z.string().min(1),
  observableEvidence: z.string().min(1),
  sourceObservationIds: z.array(z.string()).default([]),
  stepId: z.string().optional(),
  commonFailureConditions: z.array(z.string()).default([]),
  correctiveHints: z.array(z.string()).default([]),
  expertApproved: z.boolean(),
  supportStatus: evidenceSupportSchema.default('uncertain'),
  insufficientEvidenceConditions: z.array(z.string()).default([]),
  unverifiable: z.boolean().default(false),
  /** Optional expert evidence requirements (omitted on legacy Skill Cards). */
  requiredCameraPerspective: z.string().optional(),
  requiredVisibleFeatures: z.array(z.string()).optional(),
  minimumRelevantCoverage: z.string().optional(),
  referenceScaleRequirements: z.string().optional(),
  /** When omitted, treated as mandatory=true at assessment time. */
  mandatory: z.boolean().optional(),
  captureGuidance: z.string().optional(),
  recaptureSuggestions: z.array(z.string()).optional(),
});

export const visualExampleSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['correct', 'incorrect']),
  caption: z.string().min(1),
  localAssetKey: z.string().optional(),
  notes: z.string().optional(),
});

export const contrastiveExampleSchema = z.object({
  id: z.string().min(1),
  stepId: z.string().min(1),
  label: z.enum(['correct', 'incorrect']),
  localAssetKey: z.string().optional(),
  mimeType: z.enum(['image/jpeg', 'image/png']).optional(),
  byteLength: z.number().int().nonnegative().optional(),
  expertExplanation: z.string().optional(),
  commonMistake: z.string().optional(),
  visualDetails: z.string().optional(),
  expectedResult: z.string().optional(),
  createdAt: z.string().datetime(),
});

export const skillStepSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().nonnegative(),
  title: z.string().min(1),
  instructions: z.string().min(1),
  correctExamples: z.array(visualExampleSchema).default([]),
  incorrectExamples: z.array(visualExampleSchema).default([]),
  acceptanceCriteria: z.array(acceptanceCriterionSchema).default([]),
  commonMistakes: z.array(z.string()).default([]),
  progressiveHints: z.array(z.string()).default([]),
});

export const skillSchema = z.object({
  id: z.string().min(1),
  schemaVersion: z.literal(1),
  contentVersion: z.number().int().positive(),
  title: z.string().min(1).max(160),
  description: z.string().min(1).max(4000),
  category: z.string().min(1).max(80),
  difficulty: skillDifficultySchema,
  estimatedDurationMinutes: z.number().int().positive(),
  materials: z.array(z.string()).default([]),
  prerequisites: z.array(z.string()).default([]),
  learningObjectives: z.array(z.string()).default([]),
  intendedAudience: z.string().optional(),
  authorId: z.string().min(1),
  visibility: skillVisibilitySchema,
  publicationStatus: skillPublicationStatusSchema,
  steps: z.array(skillStepSchema).default([]),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  originDraftId: z.string().optional(),
  humanApprovedAt: z.string().datetime().optional(),
  remotePublished: z.literal(false).default(false),
});

export const expertObservationSchema = z.object({
  id: z.string().min(1),
  skillId: z.string().min(1),
  stepId: z.string().min(1),
  exampleIds: z.array(z.string()).default([]),
  observation: z.string().min(1),
  contrastNote: z.string().optional(),
  evidence: z.string().optional(),
  supportStatus: evidenceSupportSchema.default('uncertain'),
  candidateAcceptanceCriterion: z.string().optional(),
  additionalEvidenceNeeded: z.string().optional(),
  origin: observationOriginSchema.default('ai_suggested'),
  expertApproved: z.boolean().default(false),
  approvedForCloud: z.boolean().default(false),
  createdAt: z.string().datetime(),
});

export const observationReviewSchema = z.object({
  observationId: z.string().min(1),
  status: observationReviewStatusSchema,
  editedText: z.string().optional(),
  reviewerNote: z.string().optional(),
  reviewedAt: z.string().datetime(),
});

export const consentDecisionSchema = z.object({
  id: z.string().min(1),
  subject: z.string().min(1),
  draftId: z.string().min(1),
  contentFingerprint: z.string().min(1),
  contentVersion: z.number().int().positive(),
  classification: dataClassificationSchema,
  approvedForCloud: z.boolean(),
  decidedAt: z.string().datetime(),
  summaryShownToUser: z.string().min(1),
  payloadPreview: z.string().min(1),
  invalidated: z.boolean().default(false),
});

export const skillVersionSchema = z.object({
  skillId: z.string().min(1),
  contentVersion: z.number().int().positive(),
  publishedAt: z.string().datetime().optional(),
  changelog: z.string().optional(),
});

export const portableSkillManifestSchema = z.object({
  format: z.literal('tot-portable-skill'),
  formatVersion: z.literal(1),
  skillId: z.string().min(1),
  schemaVersion: z.literal(1),
  contentVersion: z.number().int().positive(),
  exportedAt: z.string().datetime(),
  includesSharedAssets: z.boolean(),
  assetKeys: z.array(z.string()).default([]),
});

export const skillDraftMetaSchema = z.object({
  id: z.string().min(1),
  title: z.string().default(''),
  category: z.string().default(''),
  description: z.string().default(''),
  intendedAudience: z.string().default(''),
  difficulty: skillDifficultySchema.default('beginner'),
  materials: z.array(z.string()).default([]),
  prerequisites: z.array(z.string()).default([]),
  estimatedDurationMinutes: z.number().int().positive().optional(),
  learningObjectives: z.array(z.string()).default([]),
});

export const draftStepSchema = z.object({
  id: z.string().min(1),
  order: z.number().int().nonnegative(),
  title: z.string().default(''),
  instructions: z.string().default(''),
  commonMistakes: z.array(z.string()).default([]),
  expectedResults: z.array(z.string()).default([]),
});

export const skillDraftSchema = z.object({
  id: z.string().min(1),
  schemaVersion: z.literal(1),
  contentVersion: z.number().int().positive(),
  stage: masterStudioStageSchema.default('define'),
  meta: skillDraftMetaSchema,
  steps: z.array(draftStepSchema).default([]),
  examples: z.array(contrastiveExampleSchema).default([]),
  observations: z.array(expertObservationSchema).default([]),
  reviews: z.array(observationReviewSchema).default([]),
  candidateCriteria: z.array(acceptanceCriterionSchema).default([]),
  consentId: z.string().optional(),
  synthesizedCard: skillSchema.optional(),
  cardHumanApproved: z.boolean().default(false),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  lastAutosavedAt: z.string().datetime(),
});

export const criterionAssessmentStatusSchema = z.enum([
  'SATISFIED',
  'NOT_SATISFIED',
  'INSUFFICIENT_EVIDENCE',
  'NOT_APPLICABLE',
]);

export const practiceAttemptSchema = z.object({
  id: z.string().min(1),
  skillId: z.string().min(1),
  stepId: z.string().min(1),
  localPhotoKey: z.string().min(1),
  mimeType: z.enum(['image/jpeg', 'image/png']).optional(),
  byteLength: z.number().int().nonnegative().optional(),
  createdAt: z.string().datetime(),
  synced: z.literal(false),
});

export const practiceFeedbackSchema = z.object({
  attemptId: z.string().min(1),
  skillId: z.string().min(1),
  stepId: z.string().min(1),
  operation: z.literal('apprentice.private_criterion_assessment'),
  criterionObservations: z.array(
    z.object({
      criterionId: z.string().min(1),
      observation: z.string().min(1),
      status: criterionAssessmentStatusSchema,
      /** Legacy nullable boolean retained for older UI readers; derived from status. */
      met: z.boolean().nullable(),
      evidenceAvailability: evidenceAvailabilitySchema.optional(),
      featureVisible: z.boolean().optional(),
      evidenceSufficient: z.boolean().optional(),
      supportingObservation: z.string().optional(),
      evaluable: z.boolean().optional(),
      invariantAdjusted: z.boolean().optional(),
    }),
  ),
  detectedMistakes: z.array(z.string()).default([]),
  suggestedCorrections: z.array(z.string()).default([]),
  progressiveHintsShown: z.array(z.string()).default([]),
  insufficientEvidence: z.boolean(),
  overallStatus: z.enum(['pass', 'needs_work', 'abstain']),
  inferenceSource: inferenceSourceSchema,
  requestedMode: inferenceModeSchema.default('ONLY_ON_DEVICE'),
  classification: dataClassificationSchema.default('PRIVATE_LOCAL_ONLY'),
  privateDataLeftDevice: z.literal(false).default(false),
  latencyMs: z.number().nonnegative(),
  createdAt: z.string().datetime(),
});

/** Strict model payload for on-device criterion assessment (no silent success coercion). */
export const privateCriterionAssessmentModelSchema = z.object({
  criteria: z.array(
    z.object({
      criterionId: z.string().min(1),
      status: criterionAssessmentStatusSchema,
      observation: z.string().min(1),
      evidenceAvailability: evidenceAvailabilitySchema,
      featureVisible: z.boolean(),
      evidenceSufficient: z.boolean(),
      supportingObservation: z.string().min(1),
      evaluable: z.boolean(),
    }),
  ),
  detectedMistakes: stringListSchema.default([]),
  suggestedCorrections: stringListSchema.default([]),
  insufficientEvidence: z.boolean(),
  caution: z.string().optional(),
});

export const inferenceRecordSchema = z.object({
  id: z.string().min(1),
  operation: z.string().min(1),
  classification: dataClassificationSchema,
  requestedMode: inferenceModeSchema,
  actualSource: inferenceSourceSchema,
  latencyMs: z.number().nonnegative(),
  success: z.boolean(),
  errorCode: z.string().optional(),
  createdAt: z.string().datetime(),
});

export const downloadManifestSchema = z.object({
  skillId: z.string().min(1),
  contentVersion: z.number().int().positive(),
  downloadedAt: z.string().datetime(),
  assetsReady: z.boolean(),
  offlineReady: z.boolean(),
});

export const synchronizationOperationSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['publish_skill', 'update_skill_metadata', 'report_moderation']),
  payloadSummary: z.string(),
  status: z.enum(['pending', 'in_flight', 'failed', 'completed']),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  containsPrivateMedia: z.literal(false),
});

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string().optional(),
    details: z.unknown().optional(),
  }),
});

export const visualObservationSchema = z.object({
  observations: z.array(z.string().min(1)).min(1),
  notableFeatures: z.array(z.string()).default([]),
  insufficientEvidence: z.boolean(),
  caution: z.string().optional(),
});

export const singleImageAnalysisSchema = z.object({
  exampleId: z.string().min(1),
  label: z.enum(['correct', 'incorrect']),
  observableDifferences: stringListSchema.default([]),
  visualCharacteristics: stringListSchema.default([]),
  possibleErrors: stringListSchema.default([]),
  evidence: stringListSchema.default([]),
  candidateCriteria: stringListSchema.default([]),
  additionalEvidenceNeeded: stringListSchema.default([]),
  supportStatus: evidenceSupportSchema.default('uncertain'),
  insufficientEvidence: z.boolean(),
  caution: z.string().optional(),
});

export const contrastiveComparisonSchema = z.object({
  observableDifferences: stringListSchema.default([]),
  candidateCriteria: stringListSchema.default([]),
  possibleErrors: stringListSchema.default([]),
  ambiguityNotes: stringListSchema.default([]),
  additionalEvidenceNeeded: stringListSchema.default([]),
  insufficientEvidence: z.boolean().default(false),
});

export const skillCardSynthesisSchema = z.object({
  overview: z.string().min(1),
  learningObjectives: z.array(z.string()).default([]),
  materials: z.array(z.string()).default([]),
  steps: z
    .array(
      z.object({
        stepId: z.string().min(1),
        title: z.string().min(1),
        instructions: z.string().min(1),
        acceptanceCriteria: z
          .array(
            z.object({
              description: z.string().min(1),
              observableEvidence: z.string().min(1),
              sourceObservationIds: z.array(z.string()).default([]),
              commonFailureConditions: z.array(z.string()).default([]),
              correctiveHints: z.array(z.string()).default([]),
              insufficientEvidenceConditions: z.array(z.string()).default([]),
              suggestedUnapproved: z.boolean().default(false),
            }),
          )
          .default([]),
        commonMistakes: z.array(z.string()).default([]),
        progressiveHints: z.array(z.string()).default([]),
      }),
    )
    .min(1),
  suggestedPracticeActivities: z.array(z.string()).default([]),
});

export type DataClassification = z.infer<typeof dataClassificationSchema>;
export type InferenceModeName = z.infer<typeof inferenceModeSchema>;
export type InferenceSource = z.infer<typeof inferenceSourceSchema>;
export type EvidenceSupport = z.infer<typeof evidenceSupportSchema>;
export type MasterStudioStage = z.infer<typeof masterStudioStageSchema>;
export type Skill = z.infer<typeof skillSchema>;
export type SkillCard = Skill;
export type SkillStep = z.infer<typeof skillStepSchema>;
export type SkillDraft = z.infer<typeof skillDraftSchema>;
export type DraftStep = z.infer<typeof draftStepSchema>;
export type ContrastiveExample = z.infer<typeof contrastiveExampleSchema>;
export type ExpertObservation = z.infer<typeof expertObservationSchema>;
export type ObservationReview = z.infer<typeof observationReviewSchema>;
export type AcceptanceCriterion = z.infer<typeof acceptanceCriterionSchema>;
export type ConsentDecision = z.infer<typeof consentDecisionSchema>;
export type SkillVersion = z.infer<typeof skillVersionSchema>;
export type PortableSkillManifest = z.infer<typeof portableSkillManifestSchema>;
export type PracticeAttempt = z.infer<typeof practiceAttemptSchema>;
export type PracticeFeedback = z.infer<typeof practiceFeedbackSchema>;
export type CriterionAssessmentStatus = z.infer<typeof criterionAssessmentStatusSchema>;
export type EvidenceAvailability = z.infer<typeof evidenceAvailabilitySchema>;
export type PrivateCriterionAssessmentModel = z.infer<
  typeof privateCriterionAssessmentModelSchema
>;
export type InferenceRecord = z.infer<typeof inferenceRecordSchema>;
export type DownloadManifest = z.infer<typeof downloadManifestSchema>;
export type SynchronizationOperation = z.infer<typeof synchronizationOperationSchema>;
export type VisualObservation = z.infer<typeof visualObservationSchema>;
export type SingleImageAnalysis = z.infer<typeof singleImageAnalysisSchema>;
export type ContrastiveComparison = z.infer<typeof contrastiveComparisonSchema>;
export type SkillCardSynthesis = z.infer<typeof skillCardSynthesisSchema>;
export type ApiErrorBody = z.infer<typeof apiErrorSchema>;
