import { useEffect, useState } from 'react';
import { clearLocalProductData } from '../services/persistence/db';
import { prepareOnDeviceModel } from '../services/inference';
import { detectLocalModelAvailability } from '../services/inference';
import {
  signInWithGoogle,
  signOutSession,
  subscribeAuthSession,
  type AuthSessionState,
} from '../services/auth/session';

export function SettingsPage() {
  const [message, setMessage] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [authState, setAuthState] = useState<AuthSessionState>({
    status: 'unavailable',
    reason: 'Checking Auth…',
  });

  useEffect(() => subscribeAuthSession(setAuthState), []);

  return (
    <div className="mx-auto max-w-3xl animate-fade-rise space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.22em] text-[var(--gold)]">Settings</p>
        <h1 className="font-display mt-2 text-4xl">Privacy and local readiness</h1>
      </header>

      <section className="panel rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-2xl">Account (Firebase Authentication)</h2>
        <p className="text-sm muted">
          Sign-in is optional for Master Studio drafts and Apprentice practice. Local skills remain
          usable while signed out. Publishing Skill Card metadata to Firestore requires Google
          Auth. Backend skill HTTP routes remain explicit 501 — publication uses the client
          Firestore path.
        </p>
        {authState.status === 'signed_in' ? (
          <p className="text-sm">
            Signed in as <strong>{authState.user.email ?? authState.user.uid}</strong>
            {authState.user.displayName ? ` (${authState.user.displayName})` : ''}
          </p>
        ) : null}
        {authState.status === 'signed_out' ? (
          <p className="text-sm muted">Signed out — local-only mode.</p>
        ) : null}
        {authState.status === 'unavailable' ? (
          <p className="text-sm muted">{authState.reason}</p>
        ) : null}
        {authState.status === 'error' ? (
          <p className="text-sm rounded-xl bg-[color-mix(in_srgb,var(--danger)_12%,transparent)] px-3 py-2">
            Auth error{authState.code ? ` (${authState.code})` : ''}: {authState.message}
            {authState.code === 'auth/operation-not-allowed'
              ? ' — Google provider may be disabled in Firebase Console (human action).'
              : ''}
            {authState.code === 'auth/popup-blocked'
              ? ' — Allow popups for this origin in Google Chrome, or retry; TOT falls back to redirect sign-in when popups are blocked.'
              : ''}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="rounded-xl bg-[var(--obsidian)] px-4 py-2 text-sm text-[var(--ivory)] disabled:opacity-60"
            disabled={busy || authState.status === 'unavailable'}
            onClick={() => {
              setBusy(true);
              void signInWithGoogle()
                .then((state) => {
                  setAuthState(state);
                  if (state.status === 'error') {
                    setMessage(`Sign-in failed: ${state.message}`);
                  } else if (state.status === 'signed_in') {
                    setMessage('Signed in. Session restores automatically on reload.');
                  }
                })
                .finally(() => setBusy(false));
            }}
          >
            Sign in with Google
          </button>
          <button
            type="button"
            className="rounded-xl border border-[var(--gold)] px-4 py-2 text-sm disabled:opacity-60"
            disabled={busy || authState.status !== 'signed_in'}
            onClick={() => {
              setBusy(true);
              void signOutSession()
                .then((state) => {
                  setAuthState(state);
                  setMessage('Signed out.');
                })
                .finally(() => setBusy(false));
            }}
          >
            Sign out
          </button>
        </div>
      </section>

      <section className="panel rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-2xl">Local model preparation</h2>
        <p className="text-sm muted">
          Large on-device model downloads are user-initiated. Chrome Desktop 139+ with the
          multimodal Prompt API flag is required.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="rounded-xl bg-[var(--obsidian)] px-4 py-2 text-sm text-[var(--ivory)] disabled:opacity-60"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void (async () => {
                try {
                  const availability = await detectLocalModelAvailability();
                  if (
                    availability.status === 'unsupported_browser' ||
                    availability.status === 'unavailable'
                  ) {
                    setMessage(availability.detail);
                    return;
                  }
                  await prepareOnDeviceModel('PREFER_ON_DEVICE');
                  setMessage('On-device model preparation requested through Firebase AI Logic.');
                } catch (error) {
                  setMessage(error instanceof Error ? error.message : 'Preparation failed');
                } finally {
                  setBusy(false);
                }
              })();
            }}
          >
            Prepare local model
          </button>
          <button
            type="button"
            className="rounded-xl border border-[var(--gold)] px-4 py-2 text-sm"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              void clearLocalProductData()
                .then(() => setMessage('Local product data cleared.'))
                .catch((error: unknown) =>
                  setMessage(error instanceof Error ? error.message : 'Clear failed'),
                )
                .finally(() => setBusy(false));
            }}
          >
            Delete local data
          </button>
        </div>
        {message ? <p className="text-sm">{message}</p> : null}
      </section>
    </div>
  );
}
