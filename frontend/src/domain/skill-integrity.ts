import type { Skill } from './schemas';
import { sha256Hex } from '../services/master/ids';

/** Canonicalization version for Skill Card content hashing. Bump only on breaking changes. */
export const SKILL_CANONICALIZATION_VERSION = 1 as const;

export type SkillIntegrity = {
  algorithm: 'SHA-256';
  canonicalizationVersion: typeof SKILL_CANONICALIZATION_VERSION;
  contentHash: string;
  /** Wall-clock stamp for when the hash was computed — not part of the hashed payload. */
  hashedAt: string;
  /** Optional parent Skill Card content hash for lineage (not a signature). */
  parentContentHash?: string;
};

/**
 * Immutable semantic content included in the hash.
 * Excluded: createdAt, updatedAt, remotePublished, humanApprovedAt, originDraftId,
 * integrity metadata, localAssetKey on examples, and any server sync timestamps.
 * Array order is preserved. Object keys are sorted for deterministic JSON.
 *
 * This hash detects accidental corruption / mismatch. It is NOT a digital signature,
 * identity proof, or independent authenticity guarantee.
 */
export function buildSkillIntegrityPayload(skill: Skill): unknown {
  return {
    id: skill.id,
    schemaVersion: skill.schemaVersion,
    contentVersion: skill.contentVersion,
    title: skill.title,
    description: skill.description,
    category: skill.category,
    difficulty: skill.difficulty,
    estimatedDurationMinutes: skill.estimatedDurationMinutes,
    materials: skill.materials,
    prerequisites: skill.prerequisites,
    learningObjectives: skill.learningObjectives,
    intendedAudience: skill.intendedAudience ?? null,
    authorId: skill.authorId,
    visibility: skill.visibility,
    publicationStatus: skill.publicationStatus,
    steps: skill.steps.map((step) => ({
      id: step.id,
      order: step.order,
      title: step.title,
      instructions: step.instructions,
      commonMistakes: step.commonMistakes,
      progressiveHints: step.progressiveHints,
      correctExamples: step.correctExamples.map((ex) => ({
        id: ex.id,
        kind: ex.kind,
        caption: ex.caption,
        notes: ex.notes ?? null,
      })),
      incorrectExamples: step.incorrectExamples.map((ex) => ({
        id: ex.id,
        kind: ex.kind,
        caption: ex.caption,
        notes: ex.notes ?? null,
      })),
      acceptanceCriteria: step.acceptanceCriteria.map((c) => ({
        id: c.id,
        description: c.description,
        observableEvidence: c.observableEvidence,
        sourceObservationIds: c.sourceObservationIds,
        stepId: c.stepId ?? null,
        commonFailureConditions: c.commonFailureConditions,
        correctiveHints: c.correctiveHints,
        expertApproved: c.expertApproved,
        supportStatus: c.supportStatus,
        insufficientEvidenceConditions: c.insufficientEvidenceConditions,
        unverifiable: c.unverifiable,
        requiredCameraPerspective: c.requiredCameraPerspective ?? null,
        requiredVisibleFeatures: c.requiredVisibleFeatures ?? null,
        minimumRelevantCoverage: c.minimumRelevantCoverage ?? null,
        referenceScaleRequirements: c.referenceScaleRequirements ?? null,
        mandatory: c.mandatory ?? null,
        captureGuidance: c.captureGuidance ?? null,
        recaptureSuggestions: c.recaptureSuggestions ?? null,
      })),
    })),
  };
}

function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeysDeep);
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      sorted[key] = sortKeysDeep(record[key]);
    }
    return sorted;
  }
  return value;
}

/** Deterministic JSON string for hashing. Arrays keep author order; object keys sorted. */
export function canonicalizeSkillContent(skill: Skill): string {
  const payload = sortKeysDeep(buildSkillIntegrityPayload(skill));
  return JSON.stringify(payload);
}

export async function computeSkillIntegrity(
  skill: Skill,
  options?: { parentContentHash?: string; hashedAt?: string },
): Promise<SkillIntegrity> {
  const contentHash = await sha256Hex(canonicalizeSkillContent(skill));
  return {
    algorithm: 'SHA-256',
    canonicalizationVersion: SKILL_CANONICALIZATION_VERSION,
    contentHash,
    hashedAt: options?.hashedAt ?? new Date().toISOString(),
    ...(options?.parentContentHash ? { parentContentHash: options.parentContentHash } : {}),
  };
}

export async function verifySkillIntegrity(
  skill: Skill,
  integrity: SkillIntegrity,
): Promise<{ ok: boolean; expectedHash: string; actualHash: string; reason?: string }> {
  if (integrity.algorithm !== 'SHA-256') {
    return {
      ok: false,
      expectedHash: integrity.contentHash,
      actualHash: '',
      reason: `Unsupported integrity algorithm: ${integrity.algorithm}`,
    };
  }
  if (integrity.canonicalizationVersion !== SKILL_CANONICALIZATION_VERSION) {
    return {
      ok: false,
      expectedHash: integrity.contentHash,
      actualHash: '',
      reason: `Unsupported canonicalizationVersion: ${integrity.canonicalizationVersion}`,
    };
  }
  const actualHash = await sha256Hex(canonicalizeSkillContent(skill));
  if (actualHash !== integrity.contentHash) {
    return {
      ok: false,
      expectedHash: integrity.contentHash,
      actualHash,
      reason: 'Content hash mismatch — Skill Card content does not match integrity record.',
    };
  }
  return { ok: true, expectedHash: integrity.contentHash, actualHash };
}
