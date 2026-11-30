import type { Skill } from '../../domain/schemas';
import { skillSchema } from '../../domain/schemas';

/**
 * Strip any fields that must never leave the device when publishing.
 * Rejects skills that still reference private local asset keys.
 */
export function sanitizeSkillForFirestore(skill: Skill): Skill {
  const parsed = skillSchema.parse(skill);
  if (parsed.publicationStatus !== 'published' && parsed.publicationStatus !== 'in_review') {
    throw new Error('Only human-approved / in_review Skill Cards may be prepared for Firestore.');
  }

  const steps = parsed.steps.map((step) => ({
    ...step,
    correctExamples: step.correctExamples.map((ex) => {
      if (ex.localAssetKey) {
        throw new Error(
          `Refusing Firestore publish: correct example ${ex.id} still references localAssetKey.`,
        );
      }
      return { id: ex.id, kind: ex.kind, caption: ex.caption, notes: ex.notes };
    }),
    incorrectExamples: step.incorrectExamples.map((ex) => {
      if (ex.localAssetKey) {
        throw new Error(
          `Refusing Firestore publish: incorrect example ${ex.id} still references localAssetKey.`,
        );
      }
      return { id: ex.id, kind: ex.kind, caption: ex.caption, notes: ex.notes };
    }),
  }));

  return {
    ...parsed,
    steps,
    remotePublished: true,
  };
}

export function assertNoPrivatePayload(value: unknown, path = 'root'): void {
  if (value === null || value === undefined) return;
  if (typeof value !== 'object') return;
  if (Array.isArray(value)) {
    value.forEach((item, i) => assertNoPrivatePayload(item, `${path}[${i}]`));
    return;
  }
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    const lower = key.toLowerCase();
    if (
      lower.includes('localasset') ||
      lower.includes('practice_photo') ||
      lower.includes('neversync') ||
      lower === 'blob' ||
      lower.includes('dataurl')
    ) {
      throw new Error(`Forbidden private field in Firestore payload: ${path}.${key}`);
    }
    assertNoPrivatePayload(child, `${path}.${key}`);
  }
}
