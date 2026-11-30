import type { Skill } from '../../domain/schemas';
import { skillSchema } from '../../domain/schemas';

/** Explicit allowlist for Skill Card fields eligible for remote publication. */
export const FIRESTORE_SKILL_ALLOWED_KEYS = [
  'id',
  'schemaVersion',
  'contentVersion',
  'title',
  'description',
  'category',
  'difficulty',
  'estimatedDurationMinutes',
  'materials',
  'prerequisites',
  'learningObjectives',
  'intendedAudience',
  'authorId',
  'visibility',
  'publicationStatus',
  'createdAt',
  'updatedAt',
  'humanApprovedAt',
  'remotePublished',
  'steps',
] as const;

export const FIRESTORE_STEP_ALLOWED_KEYS = [
  'id',
  'order',
  'title',
  'instructions',
  'correctExamples',
  'incorrectExamples',
  'acceptanceCriteria',
  'commonMistakes',
  'progressiveHints',
] as const;

export const FIRESTORE_EXAMPLE_ALLOWED_KEYS = ['id', 'kind', 'caption', 'notes'] as const;

export const FIRESTORE_CRITERION_ALLOWED_KEYS = [
  'id',
  'description',
  'observableEvidence',
  'sourceObservationIds',
  'stepId',
  'commonFailureConditions',
  'correctiveHints',
  'expertApproved',
  'supportStatus',
  'insufficientEvidenceConditions',
  'unverifiable',
  'requiredCameraPerspective',
  'requiredVisibleFeatures',
  'minimumRelevantCoverage',
  'referenceScaleRequirements',
  'mandatory',
  'captureGuidance',
  'recaptureSuggestions',
] as const;

function pickAllowed<T extends Record<string, unknown>>(
  value: T,
  allowed: readonly string[],
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(value, key) && value[key] !== undefined) {
      out[key] = value[key];
    }
  }
  return out;
}

/**
 * Strip to an explicit allowlist. Rejects any private local asset references.
 * Prefer allowlisting over denylisting so unknown fields never sync by accident.
 */
export function sanitizeSkillForFirestore(skill: Skill): Skill {
  const parsed = skillSchema.parse(skill);
  if (parsed.publicationStatus !== 'published' && parsed.publicationStatus !== 'in_review') {
    throw new Error('Only human-approved / in_review Skill Cards may be prepared for Firestore.');
  }

  for (const step of parsed.steps) {
    for (const ex of [...step.correctExamples, ...step.incorrectExamples]) {
      if (ex.localAssetKey) {
        throw new Error(
          `Refusing Firestore publish: example ${ex.id} still references localAssetKey.`,
        );
      }
    }
  }

  const steps = parsed.steps.map((step) => {
    const stepObj = pickAllowed(
      step as unknown as Record<string, unknown>,
      FIRESTORE_STEP_ALLOWED_KEYS,
    );
    stepObj.correctExamples = step.correctExamples.map((ex) =>
      pickAllowed(ex as unknown as Record<string, unknown>, FIRESTORE_EXAMPLE_ALLOWED_KEYS),
    );
    stepObj.incorrectExamples = step.incorrectExamples.map((ex) =>
      pickAllowed(ex as unknown as Record<string, unknown>, FIRESTORE_EXAMPLE_ALLOWED_KEYS),
    );
    stepObj.acceptanceCriteria = step.acceptanceCriteria.map((c) =>
      pickAllowed(c as unknown as Record<string, unknown>, FIRESTORE_CRITERION_ALLOWED_KEYS),
    );
    return stepObj;
  });

  const cleaned = pickAllowed(
    parsed as unknown as Record<string, unknown>,
    FIRESTORE_SKILL_ALLOWED_KEYS,
  );
  cleaned.steps = steps;
  cleaned.remotePublished = true;
  cleaned.publicationStatus = 'published';

  const reparsed = skillSchema.parse(cleaned);
  assertAllowlistOnly(reparsed);
  return reparsed;
}

export function assertAllowlistOnly(value: unknown, path = 'root'): void {
  if (value === null || value === undefined) return;
  if (typeof value !== 'object') return;
  if (Array.isArray(value)) {
    value.forEach((item, i) => assertAllowlistOnly(item, `${path}[${i}]`));
    return;
  }

  const obj = value as Record<string, unknown>;
  let allowed: readonly string[] | null = null;
  if (path === 'root') allowed = FIRESTORE_SKILL_ALLOWED_KEYS;
  else if (/^root\.steps\[\d+\]$/.test(path)) allowed = FIRESTORE_STEP_ALLOWED_KEYS;
  else if (/^root\.steps\[\d+\]\.(correct|incorrect)Examples\[\d+\]$/.test(path)) {
    allowed = FIRESTORE_EXAMPLE_ALLOWED_KEYS;
  } else if (/^root\.steps\[\d+\]\.acceptanceCriteria\[\d+\]$/.test(path)) {
    allowed = FIRESTORE_CRITERION_ALLOWED_KEYS;
  }

  if (allowed) {
    for (const key of Object.keys(obj)) {
      if (!(allowed as readonly string[]).includes(key)) {
        throw new Error(`Field not on Firestore allowlist: ${path}.${key}`);
      }
    }
  }

  for (const [key, child] of Object.entries(obj)) {
    assertAllowlistOnly(child, `${path}.${key}`);
  }
}

const FORBIDDEN_PRIVATE_KEYS = [
  'localAssetKey',
  'practice_photo',
  'neverSync',
  'blob',
  'dataUrl',
  'practiceAttempts',
  'practiceFeedback',
] as const;

/**
 * Deep denylist for private / non-shareable keys on any Firestore-bound envelope
 * (skill card, meta doc, version doc). Does not enforce the Skill Card allowlist.
 */
export function assertNoForbiddenPrivateKeys(value: unknown, path = 'root'): void {
  if (value === null || value === undefined) return;
  if (typeof value !== 'object') return;
  if (Array.isArray(value)) {
    value.forEach((item, i) => assertNoForbiddenPrivateKeys(item, `${path}[${i}]`));
    return;
  }
  const obj = value as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if ((FORBIDDEN_PRIVATE_KEYS as readonly string[]).includes(key)) {
      throw new Error(`Forbidden private field in Firestore payload: ${path}.${key}`);
    }
    assertNoForbiddenPrivateKeys(obj[key], `${path}.${key}`);
  }
}

/** Skill Card allowlist + private-key denylist. Use for sanitized Skill objects only. */
export function assertNoPrivatePayload(value: unknown, path = 'root'): void {
  assertAllowlistOnly(value, path);
  assertNoForbiddenPrivateKeys(value, path);
}
