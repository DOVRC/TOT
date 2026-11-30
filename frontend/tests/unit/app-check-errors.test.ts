import { describe, expect, it } from 'vitest';
import {
  detectAppCheckFailure,
  formatInferenceUserError,
} from '../../src/services/inference/app-check-errors';

describe('App Check error containment', () => {
  it('detects fetch-status-error 403 and returns actionable guidance', () => {
    const info = detectAppCheckFailure(
      'FetchError: fetch-status-error HTTP 403 on firebasevertexai.googleapis.com',
    );
    expect(info?.code).toBe('APP_CHECK_DENIED');
    expect(info?.sanitizedMessage).toMatch(/App Check/);
    expect(info?.actionableGuidance).toMatch(/Manage debug tokens/);
  });

  it('formats user-facing synthesis errors without inventing success', () => {
    const msg = formatInferenceUserError(
      new Error('AppCheck: fetch-status-error 403 debug token: SECRETVALUE'),
    );
    expect(msg).toMatch(/blocked by Firebase App Check/);
    expect(msg).toMatch(/APPCHECK_DEBUG_TOKENS/);
  });

  it('passes through unrelated errors', () => {
    expect(formatInferenceUserError(new Error('TIMEOUT after 120000 ms'))).toBe(
      'TIMEOUT after 120000 ms',
    );
  });
});
