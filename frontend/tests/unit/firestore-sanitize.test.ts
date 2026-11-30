import { describe, expect, it } from 'vitest';
import { precisionDiagonalFoldSkillFixture } from '../../src/domain/fixtures/precision-diagonal-fold-skill';
import {
  assertAllowlistOnly,
  sanitizeSkillForFirestore,
} from '../../src/services/firestore/sanitize-skill';

describe('Firestore skill sanitization (allowlist)', () => {
  it('allows fixture Skill Cards without localAssetKey and strips to allowlist', () => {
    const cleaned = sanitizeSkillForFirestore({
      ...precisionDiagonalFoldSkillFixture,
      publicationStatus: 'in_review',
      humanApprovedAt: new Date().toISOString(),
    });
    expect(cleaned.remotePublished).toBe(true);
    expect(cleaned.publicationStatus).toBe('published');
    assertAllowlistOnly(cleaned);
  });

  it('rejects examples that still reference private local assets', () => {
    const dirty = {
      ...precisionDiagonalFoldSkillFixture,
      publicationStatus: 'in_review' as const,
      humanApprovedAt: new Date().toISOString(),
      steps: [
        {
          ...precisionDiagonalFoldSkillFixture.steps[0]!,
          correctExamples: [
            {
              id: 'x',
              kind: 'correct' as const,
              caption: 'secret photo',
              localAssetKey: 'expert-photo-123',
            },
          ],
        },
      ],
    };
    expect(() => sanitizeSkillForFirestore(dirty)).toThrow(/localAssetKey/);
  });

  it('rejects unknown top-level fields not on the allowlist', () => {
    expect(() =>
      assertAllowlistOnly({
        id: 'x',
        title: 't',
        neverSync: true,
      }),
    ).toThrow(/allowlist/);
  });
});
