/**
 * Detect and sanitize App Check / Firebase AI Logic attestation failures.
 * Never embeds raw debug tokens or full credential material.
 */

export type AppCheckFailureInfo = {
  code: 'APP_CHECK_DENIED' | 'APP_CHECK_LIKELY';
  sanitizedMessage: string;
  actionableGuidance: string;
};

export function detectAppCheckFailure(message: string): AppCheckFailureInfo | null {
  const lower = message.toLowerCase();
  const looksLike403 =
    /\b403\b/.test(message) ||
    lower.includes('permission') ||
    lower.includes('app check') ||
    lower.includes('appcheck') ||
    lower.includes('fetch-status-error') ||
    lower.includes('firebasevertexai') ||
    lower.includes('attestation');

  if (!looksLike403) return null;

  const code =
    lower.includes('app check') ||
    lower.includes('appcheck') ||
    lower.includes('fetch-status-error')
      ? 'APP_CHECK_DENIED'
      : 'APP_CHECK_LIKELY';

  return {
    code,
    sanitizedMessage:
      'Cloud inference was blocked by Firebase App Check (HTTP 403 / attestation failure). Draft state was preserved; no Skill Card was fabricated.',
    actionableGuidance:
      'For localhost: open Diagnostics, copy the App Check debug token from the Chrome console, register it in Firebase Console → App Check → Manage debug tokens, then reload. Do not disable App Check or commit tokens. See docs/APPCHECK_DEBUG_TOKENS.md.',
  };
}

export function isTransientOnDeviceFailure(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes('kerrorunknown') ||
    lower.includes('errorunknown') ||
    lower.includes('session closed') ||
    lower.includes('model crashed') ||
    lower.includes('device model') ||
    (lower.includes('on-device') && lower.includes('failed'))
  );
}

export function formatInferenceUserError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  const appCheck = detectAppCheckFailure(raw);
  if (appCheck) {
    return `${appCheck.sanitizedMessage} ${appCheck.actionableGuidance}`;
  }
  if (isTransientOnDeviceFailure(raw)) {
    return (
      'On-device model returned a transient failure (for example Gemini Nano kErrorUnknown). ' +
      'Your practice photograph and criteria stay on this device. Wait a few seconds and retry the same photo; ' +
      'if it keeps failing, use Manual practice. Private images never fall back to cloud.'
    );
  }
  return raw;
}
