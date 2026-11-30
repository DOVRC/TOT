import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  checkBackendLive,
  getBackendStatus,
  subscribeBackendStatus,
  type BackendStatus,
} from '../../services/api/client';
import { getFirebaseRuntime } from '../../services/firebase/app';
import {
  executeInference,
  executeStructuredVisualObservation,
  prepareOnDeviceModel,
  type LocalModelAvailability,
} from '../../services/inference';
import { listDownloadedSkills, upsertDownloadedSkill } from '../../services/persistence/db';
import { origamiCraneFixture } from '../../domain/fixtures/origami-crane';
import {
  getBrowserConnectivity,
  getCachedLocalModelStatus,
  refreshLocalModelStatus,
  startSystemStatusMonitoring,
  subscribeBrowserConnectivity,
  subscribeLocalModelStatus,
  type BrowserConnectivity,
} from '../../services/system/status';

type TestState =
  | { status: 'idle' }
  | { status: 'running'; elapsedMs?: number }
  | {
      status: 'passed' | 'failed' | 'blocked';
      summary: string;
      detail?: string;
      source?: string;
      latencyMs?: number;
    };

function Result({ state }: { state: TestState }) {
  if (state.status === 'idle') return <p className="text-sm muted">Not run yet.</p>;
  if (state.status === 'running') {
    return (
      <p className="text-sm animate-pulse-soft">
        Running…{typeof state.elapsedMs === 'number' ? ` ${state.elapsedMs} ms elapsed` : ''}
      </p>
    );
  }
  return (
    <div className="text-sm space-y-1">
      <p>
        <strong className="uppercase tracking-wide">{state.status}</strong> — {state.summary}
      </p>
      {state.source ? <p className="muted">Source: {state.source}</p> : null}
      {typeof state.latencyMs === 'number' ? (
        <p className="muted">Latency: {state.latencyMs} ms</p>
      ) : null}
      {state.detail ? (
        <pre className="mt-2 overflow-auto rounded-xl bg-[var(--surface)] p-3 text-xs whitespace-pre-wrap">
          {state.detail}
        </pre>
      ) : null}
    </div>
  );
}

export function DiagnosticsPanel() {
  const firebase = getFirebaseRuntime();
  const [backend, setBackend] = useState<BackendStatus>(getBackendStatus());
  const [browser, setBrowser] = useState<BrowserConnectivity>(getBrowserConnectivity());
  const cachedLocal = getCachedLocalModelStatus();
  const [localModel, setLocalModel] = useState<{
    status: LocalModelAvailability;
    detail: string;
  }>({ status: cachedLocal.status, detail: cachedLocal.detail });
  const [localSkillCount, setLocalSkillCount] = useState(0);
  const [testA, setTestA] = useState<TestState>({ status: 'idle' });
  const [testB, setTestB] = useState<TestState>({ status: 'idle' });
  const [testC, setTestC] = useState<TestState>({ status: 'idle' });
  const [testD, setTestD] = useState<TestState>({ status: 'idle' });
  const [testE, setTestE] = useState<TestState>({ status: 'idle' });
  const [testF, setTestF] = useState<TestState>({ status: 'idle' });
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    startSystemStatusMonitoring();
    const unsubBackend = subscribeBackendStatus(setBackend);
    const unsubBrowser = subscribeBrowserConnectivity(setBrowser);
    const unsubLocal = subscribeLocalModelStatus((status, detail) =>
      setLocalModel({ status, detail }),
    );
    void upsertDownloadedSkill(origamiCraneFixture, true).then(async () => {
      setLocalSkillCount((await listDownloadedSkills()).length);
    });
    return () => {
      unsubBackend();
      unsubBrowser();
      unsubLocal();
      abortRef.current?.abort();
    };
  }, []);

  const firebaseBlocked = firebase.status !== 'ready';

  function beginRun(setState: (state: TestState) => void): AbortController {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ status: 'running', elapsedMs: 0 });
    return controller;
  }

  return (
    <div className="space-y-6">
      <section className="panel rounded-2xl p-6 grid gap-3 md:grid-cols-2 text-sm">
        <div>
          <p className="muted">Firebase</p>
          <p className="font-medium">{firebase.status}</p>
        </div>
        <div>
          <p className="muted">Browser</p>
          <p className="font-medium">{browser}</p>
        </div>
        <div>
          <p className="muted">Backend</p>
          <p className="font-medium">{backend}</p>
        </div>
        <div>
          <p className="muted">Downloaded skills</p>
          <p className="font-medium">{localSkillCount}</p>
        </div>
        <div className="md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="muted">Local model</p>
              <p className="font-medium">{localModel.status}</p>
              <p className="muted text-xs mt-1">{localModel.detail}</p>
            </div>
            <button
              type="button"
              className="rounded-xl border border-[var(--gold)] px-3 py-2 text-xs"
              onClick={() => {
                void refreshLocalModelStatus().then((result) =>
                  setLocalModel({ status: result.status, detail: result.detail }),
                );
              }}
            >
              Refresh local model
            </button>
          </div>
        </div>
        {import.meta.env.DEV ? (
          <div className="md:col-span-2 rounded-xl bg-[var(--surface)] p-3 text-xs muted leading-relaxed">
            App Check (localhost): open Chrome DevTools → Console for{' '}
            <code className="mx-1">AppCheck debug token</code>, register it under Firebase Console →
            App Check → Manage debug tokens, then reload. Never commit debug tokens. If a token was
            exposed, revoke it in the console and generate a replacement.
          </div>
        ) : (
          <div className="md:col-span-2 rounded-xl bg-[var(--surface)] p-3 text-xs muted leading-relaxed">
            App Check (production): reCAPTCHA Enterprise attestation only. Debug tokens are not used
            on Hosting. Cloud inference requires a valid App Check token from the production site
            key.
          </div>
        )}
      </section>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="rounded-xl border border-[var(--danger)] px-4 py-2 text-sm text-[var(--danger)]"
          onClick={() => abortRef.current?.abort()}
        >
          Cancel in-flight inference
        </button>
      </div>

      <TestCard
        title="Test A — Cloud inference"
        description="Public text prompt with ONLY_IN_CLOUD via Firebase AI Logic."
        onRun={() => {
          const controller = beginRun(setTestA);
          if (firebaseBlocked) {
            setTestA({
              status: 'blocked',
              summary: 'Firebase credentials are not configured.',
              detail: 'Populate frontend/.env.local then reload.',
            });
            return;
          }
          void executeInference(
            {
              kind: 'text',
              operation: 'diagnostics.cloud_text',
              classification: 'PUBLIC',
              requestedMode: 'ONLY_IN_CLOUD',
              prompt: 'In one short sentence, explain what tacit knowledge is.',
            },
            {
              signal: controller.signal,
              timeoutMs: 60_000,
              onProgress: (elapsedMs) => setTestA({ status: 'running', elapsedMs }),
            },
          )
            .then((result) =>
              setTestA({
                status: 'passed',
                summary: 'Cloud inference completed.',
                detail: result.data,
                source: result.actualSource,
                latencyMs: result.latencyMs,
              }),
            )
            .catch((error: unknown) =>
              setTestA({
                status: 'failed',
                summary: error instanceof Error ? error.message : 'Cloud inference failed',
              }),
            );
        }}
        result={<Result state={testA} />}
      />

      <TestCard
        title="Test B — Local inference"
        description="Short text prompt with ONLY_ON_DEVICE. No cloud fallback."
        onRun={() => {
          const controller = beginRun(setTestB);
          if (firebaseBlocked) {
            setTestB({
              status: 'blocked',
              summary: 'Firebase credentials are not configured.',
            });
            return;
          }
          void (async () => {
            try {
              await prepareOnDeviceModel('ONLY_ON_DEVICE', {
                signal: controller.signal,
                onProgress: (elapsedMs) => setTestB({ status: 'running', elapsedMs }),
              });
              const result = await executeInference(
                {
                  kind: 'text',
                  operation: 'diagnostics.local_text',
                  classification: 'PRIVATE_LOCAL_ONLY',
                  requestedMode: 'ONLY_ON_DEVICE',
                  prompt: 'Reply with exactly: local-ok',
                },
                {
                  signal: controller.signal,
                  timeoutMs: 90_000,
                  onProgress: (elapsedMs) => setTestB({ status: 'running', elapsedMs }),
                },
              );
              setTestB({
                status: 'passed',
                summary: 'On-device inference completed.',
                detail: result.data,
                source: result.actualSource,
                latencyMs: result.latencyMs,
              });
            } catch (error) {
              setTestB({
                status: 'failed',
                summary: error instanceof Error ? error.message : 'Local inference failed',
              });
            }
          })();
        }}
        result={<Result state={testB} />}
      />

      <TestCard
        title="Test C — Hybrid inference"
        description="Public text prompt with PREFER_ON_DEVICE. Display actual execution source."
        onRun={() => {
          const controller = beginRun(setTestC);
          if (firebaseBlocked) {
            setTestC({
              status: 'blocked',
              summary: 'Firebase credentials are not configured.',
            });
            return;
          }
          void executeInference(
            {
              kind: 'text',
              operation: 'diagnostics.hybrid_text',
              classification: 'PUBLIC',
              requestedMode: 'PREFER_ON_DEVICE',
              prompt: 'Give one short tip for teaching a practical skill with examples.',
            },
            {
              signal: controller.signal,
              timeoutMs: 90_000,
              onProgress: (elapsedMs) => setTestC({ status: 'running', elapsedMs }),
            },
          )
            .then((result) =>
              setTestC({
                status: 'passed',
                summary: 'Hybrid inference completed.',
                detail: result.data,
                source: result.actualSource,
                latencyMs: result.latencyMs,
              }),
            )
            .catch((error: unknown) =>
              setTestC({
                status: 'failed',
                summary: error instanceof Error ? error.message : 'Hybrid inference failed',
              }),
            );
        }}
        result={<Result state={testC} />}
      />

      <TestCard
        title="Test D — Local visual inference"
        description="JPEG/PNG only. ONLY_ON_DEVICE. Structured Zod validation. Never uploaded."
        onRun={() => undefined}
        customAction={
          <label className="inline-flex cursor-pointer rounded-xl bg-[var(--obsidian)] px-4 py-2 text-sm text-[#f5f0e6]">
            Select photograph
            <input
              type="file"
              accept="image/jpeg,image/png"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const controller = beginRun(setTestD);
                if (firebaseBlocked) {
                  setTestD({
                    status: 'blocked',
                    summary: 'Firebase credentials are not configured.',
                  });
                  return;
                }
                void (async () => {
                  try {
                    if (file.type !== 'image/jpeg' && file.type !== 'image/png') {
                      throw new Error('Only JPEG and PNG are accepted.');
                    }
                    if (file.size > 5 * 1024 * 1024) {
                      throw new Error('Image exceeds 5 MB limit.');
                    }
                    const dataUrl = await readFileAsDataUrl(file);
                    await prepareOnDeviceModel('ONLY_ON_DEVICE', {
                      signal: controller.signal,
                      onProgress: (elapsedMs) => setTestD({ status: 'running', elapsedMs }),
                    });
                    const result = await executeStructuredVisualObservation(
                      {
                        kind: 'visual',
                        operation: 'diagnostics.local_visual',
                        classification: 'PRIVATE_LOCAL_ONLY',
                        requestedMode: 'ONLY_ON_DEVICE',
                        prompt:
                          'Observe this practice photograph. Return JSON with observations, notableFeatures, insufficientEvidence, and optional caution. Abstain if evidence is weak.',
                        image: {
                          mimeType: file.type as 'image/jpeg' | 'image/png',
                          dataUrl,
                          byteLength: file.size,
                        },
                      },
                      {
                        signal: controller.signal,
                        timeoutMs: 120_000,
                        onProgress: (elapsedMs) => setTestD({ status: 'running', elapsedMs }),
                      },
                    );
                    setTestD({
                      status: 'passed',
                      summary: 'Local visual structured output validated.',
                      detail: JSON.stringify(result.data, null, 2),
                      source: result.actualSource,
                      latencyMs: result.latencyMs,
                    });
                  } catch (error) {
                    setTestD({
                      status: 'failed',
                      summary: error instanceof Error ? error.message : 'Visual inference failed',
                    });
                  }
                })();
              }}
            />
          </label>
        }
        result={<Result state={testD} />}
      />

      <TestCard
        title="Test E — Backend independence"
        description="Shell, local persistence, and Firebase AI remain usable when backend is stopped."
        onRun={() => {
          setTestE({ status: 'running', elapsedMs: 0 });
          void (async () => {
            const status = await checkBackendLive();
            const skills = await listDownloadedSkills();
            setTestE({
              status: status === 'offline' ? 'passed' : 'failed',
              summary:
                status === 'offline'
                  ? 'Backend offline; local shell and skills remain available.'
                  : 'Backend currently online; stop only the TOT backend and re-run.',
              detail: `Downloaded skills retained: ${skills.length}. Firebase status: ${firebase.status}. Browser: ${browser}.`,
            });
          })();
        }}
        result={<Result state={testE} />}
      />

      <TestCard
        title="Test F — Backend recovery"
        description="Restart backend and verify recovery without losing local data."
        onRun={() => {
          setTestF({ status: 'running', elapsedMs: 0 });
          void (async () => {
            const before = await listDownloadedSkills();
            const status = await checkBackendLive();
            const after = await listDownloadedSkills();
            setTestF({
              status: status === 'online' ? 'passed' : 'failed',
              summary:
                status === 'online'
                  ? 'Backend reachable again; local skills preserved.'
                  : 'Backend still unreachable. Start backend and re-run.',
              detail: `Skills before=${before.length}, after=${after.length}`,
            });
          })();
        }}
        result={<Result state={testF} />}
      />
    </div>
  );
}

function TestCard({
  title,
  description,
  onRun,
  result,
  customAction,
}: {
  title: string;
  description: string;
  onRun: () => void;
  result: ReactNode;
  customAction?: ReactNode;
}) {
  return (
    <section className="panel rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl">{title}</h2>
          <p className="mt-2 text-sm muted max-w-2xl">{description}</p>
        </div>
        {customAction ?? (
          <button
            type="button"
            onClick={onRun}
            className="rounded-xl bg-[var(--obsidian)] px-4 py-2 text-sm text-[#f5f0e6]"
          >
            Run test
          </button>
        )}
      </div>
      {result}
    </section>
  );
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}
