import { describe, expect, it } from 'vitest';
import { precisionDiagonalFoldSkillFixture } from '../../src/domain/fixtures/precision-diagonal-fold-skill';
import {
  assertNoPrivatePayload,
  sanitizeSkillForFirestore,
} from '../../src/services/firestore/sanitize-skill';

describe('Firestore skill sanitization', () => {
  it('allows fixture Skill Cards without localAssetKey', () => {
    const cleaned = sanitizeSkillForFirestore({
      ...precisionDiagonalFoldSkillFixture,
      publicationStatus: 'in_review',
      humanApprovedAt: new Date().toISOString(),
    });
    expect(cleaned.remotePublished).toBe(true);
    assertNoPrivatePayload(cleaned);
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

  it('rejects payloads containing neverSync / dataUrl keys', () => {
    expect(() =>
      assertNoPrivatePayload({ title: 'ok', neverSync: true }),
    ).toThrow(/neverSync/);
    expect(() => assertNoPrivatePayload({ image: { dataUrl: 'data:...' } })).toThrow(/dataUrl/);
  });
});
