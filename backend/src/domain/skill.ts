import { z } from 'zod';

export const skillVisibilitySchema = z.enum(['private', 'unlisted', 'public']);
export const skillPublicationStatusSchema = z.enum(['draft', 'in_review', 'published', 'archived']);
export const skillDifficultySchema = z.enum(['beginner', 'intermediate', 'advanced']);
export const evidenceSupportSchema = z.enum([
  'supported',
  'not_supported',
  'uncertain',
  'not_observable',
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
  requiredCameraPerspective: z.string().optional(),
  requiredVisibleFeatures: z.array(z.string()).optional(),
  minimumRelevantCoverage: z.string().optional(),
  referenceScaleRequirements: z.string().optional(),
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
  humanApprovedAt: z.string().datetime().optional(),
  remotePublished: z.boolean().default(false),
});

/** Public catalog projection — never includes private practice payloads. */
export const publicSkillSummarySchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  category: z.string().optional(),
  difficulty: skillDifficultySchema.optional(),
  visibility: z.literal('public'),
  publicationStatus: z.literal('published'),
  authorId: z.string().min(1),
  contentVersion: z.number().int().positive(),
  schemaVersion: z.number().int().positive().optional(),
  updatedAt: z.string().optional(),
  createdAt: z.string().optional(),
});

export const publicSkillVersionSummarySchema = z.object({
  versionId: z.string().min(1),
  skillId: z.string().min(1),
  contentVersion: z.number().int().positive(),
  authorId: z.string().min(1),
  immutable: z.literal(true),
  createdAt: z.string().optional(),
});

export type Skill = z.infer<typeof skillSchema>;
export type SkillStep = z.infer<typeof skillStepSchema>;
export type PublicSkillSummary = z.infer<typeof publicSkillSummarySchema>;
export type PublicSkillVersionSummary = z.infer<typeof publicSkillVersionSummarySchema>;
