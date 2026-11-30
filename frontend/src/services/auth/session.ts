import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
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
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code: string }).code)
          : undefined;
      onChange({
        status: 'error',
        message: error instanceof Error ? error.message : 'Auth state error',
        code,
      });
    },
  );
}

/**
 * Google sign-in via popup. Does not enable providers in Firebase Console.
 * If the provider is disabled, returns a typed error for the UI.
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

  try {
    const result = await signInWithPopup(runtime.auth, new GoogleAuthProvider());
    return { status: 'signed_in', user: mapUser(result.user) };
  } catch (error) {
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code: string }).code)
        : undefined;
    const message = error instanceof Error ? error.message : 'Google sign-in failed';
    return { status: 'error', message, code };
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
