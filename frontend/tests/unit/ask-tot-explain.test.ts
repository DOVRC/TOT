import { describe, expect, it } from 'vitest';
import { precisionDiagonalFoldSkillFixture } from '../../src/domain/fixtures/precision-diagonal-fold-skill';
import {
  buildPublicExplanationContext,
  coerceSkillExplanation,
} from '../../src/services/apprentice/explain';
import { InferencePolicyError } from '../../src/services/inference/types';
import { resolveInferenceMode } from '../../src/services/inference/policy';

describe('Ask TOT public explanation context', () => {
  it('includes only shareable text fields and never localAssetKey', () => {
    const raw = buildPublicExplanationContext(precisionDiagonalFoldSkillFixture, 'Step 1');
    expect(raw).toContain('title');
    expect(raw).toContain('acceptanceCriteria');
    expect(raw).not.toContain('localAssetKey');
    expect(raw).not.toContain('practice');
    expect(raw).not.toContain('dataUrl');
  });

  it('rejects non-shareable publication status', () => {
    expect(() =>
      buildPublicExplanationContext({
        ...precisionDiagonalFoldSkillFixture,
        publicationStatus: 'draft',
      }),
    ).toThrow(InferencePolicyError);
  });

  it('routes PUBLIC Ask TOT as PREFER_ON_DEVICE by default', () => {
    expect(resolveInferenceMode('PUBLIC', 'PREFER_ON_DEVICE')).toBe('PREFER_ON_DEVICE');
  });

  it('still forbids cloud for PRIVATE_LOCAL_ONLY visual practice', () => {
    expect(() => resolveInferenceMode('PRIVATE_LOCAL_ONLY', 'PREFER_ON_DEVICE')).toThrow(
      /ONLY_ON_DEVICE/,
    );
  });

  it('coerces fenced JSON into structured Ask TOT explanations', () => {
    const coerced = coerceSkillExplanation(
      'Here you go:\n```json\n{"explanation":"Align corners first.","usedFields":["steps"],"caveats":[]}\n```',
    );
    expect(coerced.explanation).toBe('Align corners first.');
    expect(coerced.usedFields).toEqual(['steps']);
    expect(coerced.caveats).toEqual([]);
  });

  it('falls back to raw text when JSON is absent', () => {
    const coerced = coerceSkillExplanation('Plain prose without structure.');
    expect(coerced.explanation).toContain('Plain prose');
    expect(coerced.usedFields).toEqual(['raw_text_fallback']);
  });
});
