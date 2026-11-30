import { z } from 'zod';

export const skillVisibilitySchema = z.enum(['private', 'unlisted', 'public']);
export const skillPublicationStatusSchema = z.enum(['draft', 'in_review', 'published', 'archived']);
export const skillDifficultySchema = z.enum(['beginner', 'intermediate', 'advanced']);

export const acceptanceCriterionSchema = z.object({
  id: z.string().min(1),
  description: z.string().min(1),
  observableEvidence: z.string().min(1),
  expertApproved: z.boolean(),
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
  authorId: z.string().min(1),
  visibility: skillVisibilitySchema,
  publicationStatus: skillPublicationStatusSchema,
  steps: z.array(skillStepSchema).default([]),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type Skill = z.infer<typeof skillSchema>;
export type SkillStep = z.infer<typeof skillStepSchema>;
