import { describe, expect, it } from 'vitest';
import { authPopupBlockedGuidance } from '../../src/services/auth/session';

describe('auth session guidance', () => {
  it('documents Chrome sign-in steps when popups are blocked', () => {
    const guidance = authPopupBlockedGuidance();
    expect(guidance).toContain('http://127.0.0.1:5173/settings');
    expect(guidance).toContain('Google Chrome');
    expect(guidance).toContain('popup');
    expect(guidance).toContain('Master Studio');
  });
});
