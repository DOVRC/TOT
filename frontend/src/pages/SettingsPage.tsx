import { useState } from 'react';
import { clearLocalProductData } from '../services/persistence/db';
import { prepareOnDeviceModel } from '../services/inference';
import { detectLocalModelAvailability } from '../services/inference';

export function SettingsPage() {
  const [message, setMessage] = useState<string>('');
  const [busy, setBusy] = useState(false);

  return (
    <div className="mx-auto max-w-3xl animate-fade-rise space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.22em] text-[var(--gold)]">Settings</p>
        <h1 className="font-display mt-2 text-4xl">Privacy and local readiness</h1>
      </header>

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
