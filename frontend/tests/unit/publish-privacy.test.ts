import { describe, expect, it } from 'vitest';
import { precisionDiagonalFoldSkillFixture } from '../../src/domain/fixtures/precision-diagonal-fold-skill';
import {
  assertAllowlistOnly,
  sanitizeSkillForFirestore,
} from '../../src/services/firestore/sanitize-skill';

describe('publication privacy boundaries (production integration)', () => {
  it('sanitized Skill Card never includes localAssetKey or practice histories', () => {
    const cleaned = sanitizeSkillForFirestore({
      ...precisionDiagonalFoldSkillFixture,
      publicationStatus: 'in_review',
      humanApprovedAt: new Date().toISOString(),
    });

    const raw = JSON.stringify(cleaned);
    expect(raw).not.toContain('localAssetKey');
    expect(raw).not.toContain('practiceAttempts');
    expect(raw).not.toContain('practiceFeedback');
    expect(raw).not.toContain('neverSync');
    expect(raw).not.toContain('dataUrl');
    expect(cleaned.remotePublished).toBe(true);
    assertAllowlistOnly(cleaned);
  });

  it('refuses examples that still point at private IndexedDB assets', () => {
    const dirty = {
      ...precisionDiagonalFoldSkillFixture,
      publicationStatus: 'in_review' as const,
      humanApprovedAt: new Date().toISOString(),
      steps: [
        {
          ...precisionDiagonalFoldSkillFixture.steps[0]!,
          correctExamples: [
            {
              id: 'secret',
              kind: 'correct' as const,
              caption: 'private',
              localAssetKey: 'expert-photo-xyz',
            },
          ],
        },
      ],
    };
    expect(() => sanitizeSkillForFirestore(dirty)).toThrow(/localAssetKey/);
  });
});
