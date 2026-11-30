import { describe, expect, it } from 'vitest';
import { resolveInferenceMode } from '../../src/services/inference/policy';
import { InferencePolicyError } from '../../src/services/inference/types';

describe('inference privacy policy', () => {
  it('forces ONLY_ON_DEVICE for private data', () => {
    expect(resolveInferenceMode('PRIVATE_LOCAL_ONLY')).toBe('ONLY_ON_DEVICE');
  });

  it('rejects private cloud fallback requests', () => {
    expect(() => resolveInferenceMode('PRIVATE_LOCAL_ONLY', 'PREFER_ON_DEVICE')).toThrow(
      InferencePolicyError,
    );
    expect(() => resolveInferenceMode('PRIVATE_LOCAL_ONLY', 'ONLY_IN_CLOUD')).toThrow(
      InferencePolicyError,
    );
  });

  it('requires ONLY_IN_CLOUD for approved cloud data', () => {
    expect(resolveInferenceMode('APPROVED_FOR_CLOUD')).toBe('ONLY_IN_CLOUD');
    expect(() => resolveInferenceMode('APPROVED_FOR_CLOUD', 'PREFER_ON_DEVICE')).toThrow(
      InferencePolicyError,
    );
  });

  it('allows public hybrid preferences', () => {
    expect(resolveInferenceMode('PUBLIC', 'PREFER_IN_CLOUD')).toBe('PREFER_IN_CLOUD');
    expect(resolveInferenceMode('PUBLIC')).toBe('PREFER_ON_DEVICE');
  });
});
