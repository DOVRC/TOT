import {
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { getFirebaseRuntime } from '../firebase/app';

export type AuthSessionState =
  | { status: 'unavailable'; reason: string }
  | { status: 'signed_out'; user: null }
  | { status: 'signed_in'; user: { uid: string; email: string | null; displayName: string | null } }
  | { status: 'error'; message: string; code?: string };

function mapUser(user: User) {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
  };
}

function mapAuthError(error: unknown): AuthSessionState {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code: string }).code)
      : undefined;
  const message = error instanceof Error ? error.message : 'Google sign-in failed';
  return { status: 'error', message, code };
}

/** Guidance shown when the automated/embedded browser blocks Google popups. */
export function authPopupBlockedGuidance(): string {
  return (
    'Google sign-in popup was blocked in this browser context. Use Google Chrome on ' +
    'http://127.0.0.1:5173/settings (authorized domain), allow popups for this origin, ' +
    'complete Sign in with Google, then publish from Master Studio → Transfer.'
  );
}

export function subscribeAuthSession(
  onChange: (state: AuthSessionState) => void,
): () => void {
  const runtime = getFirebaseRuntime();
  if (runtime.status !== 'ready') {
    onChange({
      status: 'unavailable',
      reason:
        runtime.status === 'not_configured'
          ? 'Firebase is not configured in this environment.'
          : runtime.message,
    });
    return () => undefined;
  }

  void getRedirectResult(runtime.auth).catch(() => {
    // Ignore stale redirect errors; onAuthStateChanged remains authoritative.
  });

  return onAuthStateChanged(
    runtime.auth,
    (user) => {
      if (user) {
        onChange({ status: 'signed_in', user: mapUser(user) });
      } else {
        onChange({ status: 'signed_out', user: null });
      }
    },
    (error) => {
      onChange(mapAuthError(error));
    },
  );
}

/**
 * Google sign-in via popup, with redirect fallback when the popup is blocked.
 * Local Master Studio / Apprentice remain usable without signing in.
 */
export async function signInWithGoogle(): Promise<AuthSessionState> {
  const runtime = getFirebaseRuntime();
  if (runtime.status !== 'ready') {
    return {
      status: 'unavailable',
      reason:
        runtime.status === 'not_configured'
          ? 'Firebase is not configured.'
          : runtime.message,
    };
  }

  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(runtime.auth, provider);
    return { status: 'signed_in', user: mapUser(result.user) };
  } catch (error) {
    const mapped = mapAuthError(error);
    if (mapped.status === 'error' && mapped.code === 'auth/popup-blocked') {
      try {
        await signInWithRedirect(runtime.auth, provider);
        return {
          status: 'unavailable',
          reason: 'Redirecting to Google sign-in…',
        };
      } catch (redirectError) {
        return mapAuthError(redirectError);
      }
    }
    return mapped;
  }
}

export async function signOutSession(): Promise<AuthSessionState> {
  const runtime = getFirebaseRuntime();
  if (runtime.status !== 'ready') {
    return {
      status: 'unavailable',
      reason: 'Firebase Auth is unavailable.',
    };
  }
  await signOut(runtime.auth);
  return { status: 'signed_out', user: null };
}
