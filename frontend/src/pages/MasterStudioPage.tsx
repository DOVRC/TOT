import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, LoaderCircle, Plus, Trash2, Upload } from 'lucide-react';
import type {
  ContrastiveExample,
  InferenceSource,
  MasterStudioStage,
  SkillDraft,
} from '../domain/schemas';
import { precisionDiagonalFoldGuidance } from '../domain/fixtures/precision-diagonal-fold';
import { InferenceMeta } from '../features/master-studio/InferenceMeta';
import { StageNav } from '../features/master-studio/StageNav';
import { SkillCardViewer } from '../features/master-studio/SkillCardViewer';
import {
  addExpertObservation,
  applyObservationReview,
  autosaveDraft,
  buildCloudPayloadPreview,
  createConsentDecision,
  createEmptyDraft,
  createId,
  downloadPortableFile,
  buildPortablePackage,
  getApprovedObservations,
  listDrafts,
  loadDraft,
  observationProvenanceLabel,
  removeExample,
  removeExpertPhoto,
  reorderSteps,
  runContrastiveVisualAnalysis,
  setDraftStage,
  storeExpertPhoto,
  synthesizeSkillCard,
  updateDraftMeta,
  upsertExample,
  upsertStep,
} from '../services/master';
import { formatInferenceUserError } from '../services/inference/app-check-errors';
import { createPublicationConsent } from '../services/master/publication-consent';
import { publishSkillToFirestore } from '../services/firestore/skills-repository';
import { getFirebaseRuntime } from '../services/firebase/app';
import { getPrivateBlob, upsertDownloadedSkill } from '../services/persistence/db';

type AutosaveState = 'idle' | 'saving' | 'saved' | 'error';

export function MasterStudioPage() {
  const [draft, setDraft] = useState<SkillDraft | null>(null);
  const [drafts, setDrafts] = useState<SkillDraft[]>([]);
  const [autosave, setAutosave] = useState<AutosaveState>('idle');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [analysisMeta, setAnalysisMeta] = useState<{
    latencyMs?: number;
    sources?: InferenceSource[];
    progress?: string;
  }>({});
  const [synthesisMeta, setSynthesisMeta] = useState<{
    latencyMs?: number;
    actualSource?: InferenceSource;
    validationStatus?: string;
  }>({});
  const [payloadPreview, setPayloadPreview] = useState('');
  const [activeStepId, setActiveStepId] = useState<string>('');
  const [newObservation, setNewObservation] = useState('');
  const analysisLock = useRef(false);
  const synthesisLock = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const refreshDraftList = useCallback(async () => {
    setDrafts(await listDrafts());
  }, []);

  useEffect(() => {
    void (async () => {
      await refreshDraftList();
      const existing = await listDrafts();
      if (existing[0]) {
        setDraft(existing[0]);
        setActiveStepId(existing[0].steps[0]?.id ?? '');
      } else {
        const created = createEmptyDraft({
          title: precisionDiagonalFoldGuidance.title,
          category: precisionDiagonalFoldGuidance.category,
          description: precisionDiagonalFoldGuidance.description,
          materials: [...precisionDiagonalFoldGuidance.materials],
          prerequisites: [...precisionDiagonalFoldGuidance.prerequisites],
          difficulty: precisionDiagonalFoldGuidance.difficulty,
          estimatedDurationMinutes: precisionDiagonalFoldGuidance.estimatedDurationMinutes,
          learningObjectives: [...precisionDiagonalFoldGuidance.learningObjectives],
          intendedAudience: precisionDiagonalFoldGuidance.intendedAudience,
        });
        const saved = await autosaveDraft(created);
        setDraft(saved);
        setActiveStepId(saved.steps[0]?.id ?? '');
        await refreshDraftList();
      }
    })();
  }, [refreshDraftList]);

  const persist = useCallback(
    async (next: SkillDraft) => {
      setDraft(next);
      setAutosave('saving');
      try {
        const saved = await autosaveDraft(next);
        setDraft(saved);
        setAutosave('saved');
        await refreshDraftList();
      } catch {
        setAutosave('error');
      }
    },
    [refreshDraftList],
  );

  const exampleSignature = draft?.examples.map((e) => `${e.id}:${e.localAssetKey ?? ''}`).join('|');

  useEffect(() => {
    if (!draft) return;
    const examples = draft.examples;
    let cancelled = false;
    void (async () => {
      const urls: Record<string, string> = {};
      for (const example of examples) {
        if (!example.localAssetKey) continue;
        const blob = await getPrivateBlob(example.localAssetKey);
        if (blob && !cancelled) {
          urls[example.id] = URL.createObjectURL(blob.blob);
        }
      }
      if (!cancelled) {
        setPreviewUrls((prev) => {
          Object.values(prev).forEach((u) => URL.revokeObjectURL(u));
          return urls;
        });
      }
    })();
    return () => {
      cancelled = true;
    };
    // Refresh object URLs when example asset keys change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft?.id, exampleSignature]);

  const activeStep = useMemo(
    () => draft?.steps.find((s) => s.id === activeStepId) ?? draft?.steps[0],
    [draft, activeStepId],
  );

  const approved = useMemo(() => (draft ? getApprovedObservations(draft) : []), [draft]);

  if (!draft || !activeStep) {
    return (
      <div className="mx-auto max-w-5xl animate-fade-rise">
        <p className="muted">Loading Master Studio…</p>
      </div>
    );
  }

  const currentDraft: SkillDraft = draft;
  const currentStep = activeStep;

  async function startNewDraft() {
    const created = createEmptyDraft();
    const saved = await autosaveDraft(created);
    setDraft(saved);
    setActiveStepId(saved.steps[0]?.id ?? '');
    setError(null);
    await refreshDraftList();
  }

  async function openDraft(id: string) {
    const loaded = await loadDraft(id);
    if (!loaded) return;
    setDraft(loaded);
    setActiveStepId(loaded.steps[0]?.id ?? '');
    setError(null);
  }

  function go(stage: MasterStudioStage) {
    void persist(setDraftStage(currentDraft, stage));
  }

  async function onUpload(label: 'correct' | 'incorrect', file: File | null) {
    if (!file) return;
    setError(null);
    try {
      const exampleId = createId('ex');
      const stored = await storeExpertPhoto({
        draftId: currentDraft.id,
        exampleId,
        file,
      });
      const example: ContrastiveExample = {
        id: exampleId,
        stepId: currentStep.id,
        label,
        localAssetKey: stored.localAssetKey,
        mimeType: stored.mimeType,
        byteLength: stored.byteLength,
        createdAt: new Date().toISOString(),
      };
      await persist(upsertExample(currentDraft, example));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed');
    }
  }

  async function onRemoveExample(example: ContrastiveExample) {
    if (example.localAssetKey) {
      await removeExpertPhoto(example.localAssetKey);
    }
    await persist(removeExample(currentDraft, example.id));
  }

  async function runAnalysis() {
    if (analysisLock.current) return;
    analysisLock.current = true;
    setBusy(true);
    setError(null);
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    try {
      const result = await runContrastiveVisualAnalysis(currentDraft, currentStep.id, {
        signal: abortRef.current.signal,
        onAnalysisProgress: (p) => {
          setAnalysisMeta({
            progress: `${p.phase} · ${p.completedImages}/${p.totalImages} · ${p.elapsedMs} ms`,
            latencyMs: p.elapsedMs,
            sources: p.lastSource ? [p.lastSource] : undefined,
          });
        },
      });
      const next: SkillDraft = {
        ...currentDraft,
        observations: [
          ...currentDraft.observations.filter((o) => o.stepId !== currentStep.id),
          ...result.observations,
        ],
        reviews: currentDraft.reviews.filter(
          (r) => !result.observations.some((o) => o.id === r.observationId),
        ),
        stage: 'review',
        consentId: undefined,
        contentVersion: currentDraft.contentVersion + 1,
        updatedAt: new Date().toISOString(),
      };
      await persist(next);
      setAnalysisMeta({
        latencyMs: result.totalLatencyMs,
        sources: result.sources,
        progress: 'done',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Contrastive analysis failed');
    } finally {
      analysisLock.current = false;
      setBusy(false);
    }
  }

  async function authorizeCloud() {
    setBusy(true);
    setError(null);
    try {
      const preview = buildCloudPayloadPreview(currentDraft, approved);
      setPayloadPreview(preview);
      const consent = await createConsentDecision({
        draft: currentDraft,
        approvedObservations: approved,
        approved: true,
      });
      await persist({
        ...currentDraft,
        consentId: consent.id,
        stage: 'synthesize',
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Consent failed');
    } finally {
      setBusy(false);
    }
  }

  async function runSynthesis() {
    if (!currentDraft.consentId || synthesisLock.current) return;
    synthesisLock.current = true;
    setBusy(true);
    setError(null);
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    try {
      const result = await synthesizeSkillCard(currentDraft, currentDraft.consentId, {
        signal: abortRef.current.signal,
      });
      await persist({
        ...currentDraft,
        synthesizedCard: result.card,
        cardHumanApproved: false,
        stage: 'card_review',
        updatedAt: new Date().toISOString(),
      });
      setSynthesisMeta({
        latencyMs: result.latencyMs,
        actualSource: result.actualSource,
        validationStatus: result.validationStatus,
      });
    } catch (err) {
      // Preserve draft/consent on failure — do not clear stage or invent a Skill Card.
      setError(formatInferenceUserError(err));
    } finally {
      synthesisLock.current = false;
      setBusy(false);
    }
  }

  async function finalizeManuallyAuthoredCard() {
    setBusy(true);
    setError(null);
    try {
      const { buildManuallyAuthoredSkillCard } = await import('../services/master/manual-card');
      const card = buildManuallyAuthoredSkillCard(currentDraft);
      await persist({
        ...currentDraft,
        synthesizedCard: card,
        cardHumanApproved: false,
        stage: 'card_review',
        updatedAt: new Date().toISOString(),
      });
      setSynthesisMeta({
        latencyMs: 0,
        actualSource: 'UNKNOWN',
        validationStatus: 'MANUALLY_AUTHORED',
      });
      setStatusNote(
        'Skill Card assembled locally as MANUALLY_AUTHORED. This is not Gemini cloud synthesis.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Manual finalization failed');
    } finally {
      setBusy(false);
    }
  }

  async function approveCard() {
    if (!currentDraft.synthesizedCard) return;
    const approvedCard = {
      ...currentDraft.synthesizedCard,
      publicationStatus: 'in_review' as const,
      humanApprovedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await upsertDownloadedSkill(approvedCard, false, true);
    await persist({
      ...currentDraft,
      synthesizedCard: approvedCard,
      cardHumanApproved: true,
      stage: 'transfer',
      updatedAt: new Date().toISOString(),
    });
  }

  const stepExamples = currentDraft.examples.filter((e) => e.stepId === currentStep.id);
  const correctExamples = stepExamples.filter((e) => e.label === 'correct');
  const incorrectExamples = stepExamples.filter((e) => e.label === 'incorrect');

  return (
    <div className="mx-auto max-w-6xl animate-fade-rise space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[var(--gold)]">Master Studio</p>
          <h1 className="font-display mt-2 text-4xl">Contrastive knowledge capture</h1>
          <p className="mt-3 muted max-w-2xl text-sm leading-relaxed">
            Capture correct and incorrect execution, extract observations on-device, approve as an
            expert, then optionally authorize cloud Skill Card synthesis. Private photographs stay
            on this device.
          </p>
        </div>
        <div className="text-right text-xs muted space-y-1">
          <p>
            Autosave:{' '}
            {autosave === 'saving'
              ? 'saving…'
              : autosave === 'saved'
                ? `saved ${new Date(draft.lastAutosavedAt).toLocaleTimeString()}`
                : autosave === 'error'
                  ? 'error'
                  : 'idle'}
          </p>
          <p>Content v{draft.contentVersion}</p>
          <p>Backend not required for drafts</p>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="rounded-xl bg-[var(--obsidian)] px-3 py-2 text-xs text-[var(--ivory)]"
          onClick={() => void startNewDraft()}
        >
          New draft
        </button>
        <label className="text-xs muted">
          Open draft{' '}
          <select
            className="ml-2 rounded-lg border border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-white/70 px-2 py-1"
            value={draft.id}
            onChange={(e) => void openDraft(e.target.value)}
          >
            {drafts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.meta.title || 'Untitled'} ({d.stage})
              </option>
            ))}
          </select>
        </label>
      </div>

      <StageNav stage={draft.stage} onSelect={go} />

      {error ? (
        <div
          className="rounded-xl border border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_10%,white)] p-3 text-sm"
          role="alert"
        >
          {error}
        </div>
      ) : null}
      {statusNote ? (
        <div
          className="rounded-xl border border-[var(--gold)] bg-[var(--surface)] p-3 text-sm"
          role="status"
        >
          {statusNote}
        </div>
      ) : null}

      {draft.stage === 'define' ? (
        <section className="panel space-y-4 rounded-2xl p-6">
          <h2 className="font-display text-3xl">Define the skill</h2>
          <p className="text-sm muted">
            Start minimal. Demo guidance available for{' '}
            <strong>{precisionDiagonalFoldGuidance.title}</strong> — proposed criteria only, not
            experimentally validated.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            <Field
              label="Title"
              value={draft.meta.title}
              onChange={(v) => void persist(updateDraftMeta(draft, { title: v }))}
            />
            <Field
              label="Category"
              value={draft.meta.category}
              onChange={(v) => void persist(updateDraftMeta(draft, { category: v }))}
            />
            <Field
              label="Audience"
              value={draft.meta.intendedAudience}
              onChange={(v) => void persist(updateDraftMeta(draft, { intendedAudience: v }))}
            />
            <label className="text-sm">
              <span className="muted">Difficulty</span>
              <select
                className="mt-1 w-full rounded-xl border border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-white/70 px-3 py-2"
                value={draft.meta.difficulty}
                onChange={(e) =>
                  void persist(
                    updateDraftMeta(draft, {
                      difficulty: e.target.value as SkillDraft['meta']['difficulty'],
                    }),
                  )
                }
              >
                <option value="beginner">beginner</option>
                <option value="intermediate">intermediate</option>
                <option value="advanced">advanced</option>
              </select>
            </label>
          </div>
          <label className="block text-sm">
            <span className="muted">Description</span>
            <textarea
              className="mt-1 w-full rounded-xl border border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-white/70 px-3 py-2"
              rows={3}
              value={draft.meta.description}
              onChange={(e) =>
                void persist(updateDraftMeta(draft, { description: e.target.value }))
              }
            />
          </label>
          <Field
            label="Materials (comma-separated)"
            value={draft.meta.materials.join(', ')}
            onChange={(v) =>
              void persist(
                updateDraftMeta(draft, {
                  materials: v
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                }),
              )
            }
          />
          <Field
            label="Prerequisites (comma-separated)"
            value={draft.meta.prerequisites.join(', ')}
            onChange={(v) =>
              void persist(
                updateDraftMeta(draft, {
                  prerequisites: v
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                }),
              )
            }
          />
          <Field
            label="Learning objectives (comma-separated)"
            value={draft.meta.learningObjectives.join(', ')}
            onChange={(v) =>
              void persist(
                updateDraftMeta(draft, {
                  learningObjectives: v
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                }),
              )
            }
          />
          <Field
            label="Estimated minutes"
            value={String(draft.meta.estimatedDurationMinutes ?? '')}
            onChange={(v) =>
              void persist(
                updateDraftMeta(draft, {
                  estimatedDurationMinutes: Number(v) > 0 ? Number(v) : undefined,
                }),
              )
            }
          />
          <button
            type="button"
            className="rounded-xl bg-[var(--obsidian)] px-4 py-2 text-sm text-[var(--ivory)]"
            onClick={() => go('capture')}
          >
            Continue to capture
          </button>
        </section>
      ) : null}

      {draft.stage === 'capture' ? (
        <section className="space-y-4">
          <div className="panel rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-3xl">Capture practical examples</h2>
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--surface)] px-3 py-2 text-xs"
                onClick={() => {
                  const id = createId('step');
                  void persist(
                    upsertStep(draft, {
                      id,
                      order: draft.steps.length,
                      title: `Step ${draft.steps.length + 1}`,
                      instructions: '',
                      commonMistakes: [],
                      expectedResults: [],
                    }),
                  );
                  setActiveStepId(id);
                }}
              >
                <Plus size={14} /> Add step
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {draft.steps
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((step) => (
                  <button
                    key={step.id}
                    type="button"
                    className={[
                      'rounded-lg px-3 py-1.5 text-xs',
                      step.id === activeStep.id
                        ? 'bg-[var(--obsidian)] text-[var(--ivory)]'
                        : 'bg-[var(--surface)]',
                    ].join(' ')}
                    onClick={() => setActiveStepId(step.id)}
                  >
                    {step.title || `Step ${step.order + 1}`}
                  </button>
                ))}
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <Field
                label="Step title"
                value={activeStep.title}
                onChange={(v) => void persist(upsertStep(draft, { ...activeStep, title: v }))}
              />
              <div className="flex items-end gap-2">
                <button
                  type="button"
                  className="rounded-xl bg-[var(--surface)] px-3 py-2 text-xs"
                  disabled={activeStep.order === 0}
                  onClick={() => {
                    const ordered = draft.steps
                      .slice()
                      .sort((a, b) => a.order - b.order)
                      .map((s) => s.id);
                    const idx = ordered.indexOf(activeStep.id);
                    if (idx <= 0) return;
                    [ordered[idx - 1], ordered[idx]] = [ordered[idx]!, ordered[idx - 1]!];
                    void persist(reorderSteps(draft, ordered));
                  }}
                >
                  Move up
                </button>
                <button
                  type="button"
                  className="rounded-xl bg-[var(--surface)] px-3 py-2 text-xs"
                  onClick={() => {
                    const ordered = draft.steps
                      .slice()
                      .sort((a, b) => a.order - b.order)
                      .map((s) => s.id);
                    const idx = ordered.indexOf(activeStep.id);
                    if (idx < 0 || idx >= ordered.length - 1) return;
                    [ordered[idx], ordered[idx + 1]] = [ordered[idx + 1]!, ordered[idx]!];
                    void persist(reorderSteps(draft, ordered));
                  }}
                >
                  Move down
                </button>
              </div>
            </div>
            <label className="block text-sm">
              <span className="muted">Instructions</span>
              <textarea
                className="mt-1 w-full rounded-xl border border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-white/70 px-3 py-2"
                rows={3}
                value={activeStep.instructions}
                onChange={(e) =>
                  void persist(upsertStep(draft, { ...activeStep, instructions: e.target.value }))
                }
              />
            </label>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ExampleColumn
              title="Correct execution"
              tone="success"
              examples={correctExamples}
              previewUrls={previewUrls}
              onUpload={(file) => void onUpload('correct', file)}
              onRemove={(ex) => void onRemoveExample(ex)}
              onNote={(ex, field, value) =>
                void persist(upsertExample(draft, { ...ex, [field]: value }))
              }
            />
            <ExampleColumn
              title="Incorrect execution"
              tone="danger"
              examples={incorrectExamples}
              previewUrls={previewUrls}
              onUpload={(file) => void onUpload('incorrect', file)}
              onRemove={(ex) => void onRemoveExample(ex)}
              onNote={(ex, field, value) =>
                void persist(upsertExample(draft, { ...ex, [field]: value }))
              }
            />
          </div>

          <p className="text-xs muted">
            Privacy: unpublished photographs stay in IndexedDB on this device. They are never
            uploaded to Firebase Storage, the backend, or analytics.
          </p>
          <button
            type="button"
            className="rounded-xl bg-[var(--obsidian)] px-4 py-2 text-sm text-[var(--ivory)]"
            onClick={() => go('analyze')}
          >
            Continue to analysis
          </button>
        </section>
      ) : null}

      {draft.stage === 'analyze' ? (
        <section className="panel space-y-4 rounded-2xl p-6">
          <h2 className="font-display text-3xl">Contrastive visual analysis</h2>
          <p className="text-sm muted">
            Operation <code>{'master.private_example_analysis'}</code> runs{' '}
            <strong>ONLY_ON_DEVICE</strong> per photograph, then compares structured notes
            on-device. Cloud fallback for private images is forbidden.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl bg-[var(--surface)] p-3 text-sm">
              Correct photos: {correctExamples.length}
            </div>
            <div className="rounded-xl bg-[var(--surface)] p-3 text-sm">
              Incorrect photos: {incorrectExamples.length}
            </div>
          </div>
          {analysisMeta.progress ? (
            <p className="text-xs muted">Progress: {analysisMeta.progress}</p>
          ) : null}
          <InferenceMeta
            requestedMode="ONLY_ON_DEVICE"
            actualSource={analysisMeta.sources?.[analysisMeta.sources.length - 1]}
            latencyMs={analysisMeta.latencyMs}
            classification="PRIVATE_LOCAL_ONLY"
            privateDataLeftDevice={false}
            humanAuthorizationRequired={false}
            validationStatus={analysisMeta.progress === 'done' ? 'passed' : undefined}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--obsidian)] px-4 py-2 text-sm text-[var(--ivory)] disabled:opacity-60"
              onClick={() => void runAnalysis()}
            >
              {busy ? <LoaderCircle className="animate-spin" size={16} /> : null}
              {busy ? 'Analyzing on-device…' : 'Run on-device contrastive analysis'}
            </button>
            <button
              type="button"
              className="rounded-xl bg-[var(--surface)] px-4 py-2 text-sm"
              onClick={() => abortRef.current?.abort()}
            >
              Cancel
            </button>
            <button
              type="button"
              className="rounded-xl bg-[var(--surface)] px-4 py-2 text-sm"
              onClick={() => go('review')}
            >
              Skip to review
            </button>
          </div>
          {busy ? (
            <p className="text-xs muted" aria-live="polite">
              Waiting for a real Gemini Nano response. Private photos stay on-device. Expect 10–40s;
              cancel is available — progress is not fabricated.
            </p>
          ) : null}
        </section>
      ) : null}

      {draft.stage === 'review' ? (
        <section className="panel space-y-4 rounded-2xl p-6">
          <h2 className="font-display text-3xl">Expert review</h2>
          <p className="text-sm muted">
            AI suggestions never become expert-validated knowledge until you accept, edit, or reject
            them. Provenance is retained on every observation.
          </p>
          <div className="space-y-3">
            {draft.observations
              .filter((o) => o.stepId === activeStep.id)
              .map((obs) => {
                const review = draft.reviews.find((r) => r.observationId === obs.id);
                return (
                  <article
                    key={obs.id}
                    className="rounded-xl bg-[var(--surface)] p-4 text-sm space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="font-medium leading-relaxed">{obs.observation}</p>
                      <span className="text-xs uppercase tracking-wide">
                        {observationProvenanceLabel(obs, draft)}
                      </span>
                    </div>
                    {obs.evidence ? <p className="muted">Evidence: {obs.evidence}</p> : null}
                    {obs.candidateAcceptanceCriterion ? (
                      <p className="muted">
                        Candidate criterion: {obs.candidateAcceptanceCriterion}
                      </p>
                    ) : null}
                    <p className="text-xs muted">Support: {obs.supportStatus}</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="rounded-lg bg-[var(--obsidian)] px-3 py-1.5 text-xs text-[var(--ivory)]"
                        onClick={() =>
                          void persist(applyObservationReview(draft, obs.id, 'accepted'))
                        }
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className="rounded-lg bg-[var(--surface-strong)] px-3 py-1.5 text-xs"
                        onClick={() => {
                          const edited = window.prompt('Edit observation', obs.observation);
                          if (edited && edited.trim()) {
                            void persist(
                              applyObservationReview(draft, obs.id, 'edited', edited.trim()),
                            );
                          }
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="rounded-lg bg-[var(--surface-strong)] px-3 py-1.5 text-xs"
                        onClick={() =>
                          void persist(applyObservationReview(draft, obs.id, 'rejected'))
                        }
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        className="rounded-lg bg-[var(--surface-strong)] px-3 py-1.5 text-xs"
                        onClick={() =>
                          void persist(
                            applyObservationReview(draft, obs.id, 'visually_unverifiable'),
                          )
                        }
                      >
                        Not visually verifiable
                      </button>
                    </div>
                    {review ? (
                      <p className="text-xs muted">Review status: {review.status}</p>
                    ) : null}
                  </article>
                );
              })}
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              className="min-w-[240px] flex-1 rounded-xl border border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-white/70 px-3 py-2 text-sm"
              placeholder="Add an original expert observation"
              value={newObservation}
              onChange={(e) => setNewObservation(e.target.value)}
            />
            <button
              type="button"
              className="rounded-xl bg-[var(--obsidian)] px-4 py-2 text-sm text-[var(--ivory)]"
              onClick={() => {
                if (!newObservation.trim()) return;
                void persist(
                  addExpertObservation(draft, {
                    stepId: activeStep.id,
                    observation: newObservation.trim(),
                  }),
                );
                setNewObservation('');
              }}
            >
              Add observation
            </button>
          </div>
          <p className="text-sm">
            Approved observations: <strong>{approved.length}</strong>
          </p>
          <button
            type="button"
            className="rounded-xl bg-[var(--obsidian)] px-4 py-2 text-sm text-[var(--ivory)]"
            onClick={() => {
              setPayloadPreview(buildCloudPayloadPreview(draft, approved));
              go('consent');
            }}
          >
            Continue to cloud consent
          </button>
        </section>
      ) : null}

      {draft.stage === 'consent' ? (
        <section className="panel space-y-4 rounded-2xl p-6">
          <h2 className="font-display text-3xl">Explicit cloud consent</h2>
          <p className="text-sm muted">
            Review the exact structured payload that will leave the device. Private photographs are
            excluded. Changing approved content invalidates prior authorization.
          </p>
          <pre className="max-h-80 overflow-auto rounded-xl bg-[var(--obsidian)] p-4 text-xs text-[var(--ivory)]">
            {payloadPreview || buildCloudPayloadPreview(draft, approved)}
          </pre>
          <button
            type="button"
            disabled={busy || approved.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--obsidian)] px-4 py-2 text-sm text-[var(--ivory)] disabled:opacity-60"
            onClick={() => void authorizeCloud()}
          >
            {busy ? <LoaderCircle className="animate-spin" size={16} /> : <Check size={16} />}I
            authorize cloud synthesis of this payload
          </button>
        </section>
      ) : null}

      {draft.stage === 'synthesize' ? (
        <section className="panel space-y-4 rounded-2xl p-6">
          <h2 className="font-display text-3xl">Cloud Skill Card synthesis</h2>
          <p className="text-sm muted">
            Uses Firebase AI Logic <code>ONLY_IN_CLOUD</code> with classification{' '}
            <code>APPROVED_FOR_CLOUD</code>. Consent is enforced in the synthesis service.
          </p>
          <InferenceMeta
            requestedMode="ONLY_IN_CLOUD"
            actualSource={synthesisMeta.actualSource}
            latencyMs={synthesisMeta.latencyMs}
            classification="APPROVED_FOR_CLOUD"
            privateDataLeftDevice={false}
            humanAuthorizationRequired
            validationStatus={synthesisMeta.validationStatus}
          />
          <button
            type="button"
            disabled={busy || !draft.consentId}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--obsidian)] px-4 py-2 text-sm text-[var(--ivory)] disabled:opacity-60"
            onClick={() => void runSynthesis()}
          >
            {busy ? <LoaderCircle className="animate-spin" size={16} /> : null}
            Generate Skill Card
          </button>
          <div className="rounded-xl bg-[var(--surface)] p-4 space-y-2">
            <p className="text-sm font-medium">Resilience: manual finalization</p>
            <p className="text-xs muted">
              If cloud synthesis fails (for example App Check 403), assemble a Skill Card from
              approved observations and draft steps. Origin is labeled{' '}
              <code>MANUALLY_AUTHORED</code> — never presented as successful Gemini cloud synthesis.
            </p>
            <button
              type="button"
              disabled={busy}
              className="rounded-xl bg-[var(--surface-strong)] px-4 py-2 text-sm disabled:opacity-60"
              onClick={() => void finalizeManuallyAuthoredCard()}
            >
              Finalize Skill Card manually (MANUALLY_AUTHORED)
            </button>
          </div>
        </section>
      ) : null}

      {draft.stage === 'card_review' && draft.synthesizedCard ? (
        <section className="panel space-y-4 rounded-2xl p-6">
          <h2 className="font-display text-3xl">Skill Card review</h2>
          <p className="text-sm muted">
            {draft.synthesizedCard.description.includes('MANUALLY_AUTHORED')
              ? 'Manually authored card — not cloud-synthesized. Confirm criteria, then approve.'
              : 'Unreviewed AI output remains a draft. Final human approval is required before sharing.'}
          </p>
          <InferenceMeta
            requestedMode="ONLY_IN_CLOUD"
            actualSource={synthesisMeta.actualSource}
            latencyMs={synthesisMeta.latencyMs}
            classification="APPROVED_FOR_CLOUD"
            privateDataLeftDevice={false}
            humanAuthorizationRequired
            validationStatus={synthesisMeta.validationStatus}
          />
          <SkillCardViewer skill={draft.synthesizedCard} />
          <button
            type="button"
            className="rounded-xl bg-[var(--obsidian)] px-4 py-2 text-sm text-[var(--ivory)]"
            onClick={() => void approveCard()}
          >
            Approve and save locally
          </button>
        </section>
      ) : null}

      {draft.stage === 'transfer' && draft.synthesizedCard ? (
        <section className="panel space-y-4 rounded-2xl p-6">
          <h2 className="font-display text-3xl">Save and transfer</h2>
          <p className="text-sm muted">
            Local save and portable export work offline. Remote Firestore publication requires
            sign-in and a separate publication consent — never uploads private photographs.
          </p>
          <InferenceMeta
            requestedMode="ONLY_IN_CLOUD"
            actualSource={synthesisMeta.actualSource}
            latencyMs={synthesisMeta.latencyMs}
            classification="APPROVED_FOR_CLOUD"
            privateDataLeftDevice={false}
            humanAuthorizationRequired
            validationStatus={synthesisMeta.validationStatus}
          />
          <div className="flex flex-wrap gap-2">
            <Link
              to="/library"
              className="rounded-xl bg-[var(--obsidian)] px-4 py-2 text-sm text-[var(--ivory)]"
            >
              Open Skill Library
            </Link>
            <Link
              to={`/apprentice?skillId=${draft.synthesizedCard.id}`}
              className="rounded-xl bg-[var(--surface)] px-4 py-2 text-sm"
            >
              Open in Apprentice Mode
            </Link>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--surface)] px-4 py-2 text-sm"
              onClick={() => {
                void (async () => {
                  try {
                    const pkg = await buildPortablePackage(draft.synthesizedCard!);
                    downloadPortableFile(pkg);
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Export failed');
                  }
                })();
              }}
            >
              <Upload size={14} /> Export approved JSON
            </button>
            <button
              type="button"
              disabled={busy || !draft.cardHumanApproved}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--obsidian)] px-4 py-2 text-sm text-[var(--ivory)] disabled:opacity-60"
              onClick={() => {
                void (async () => {
                  setBusy(true);
                  setError(null);
                  setStatusNote(null);
                  try {
                    const runtime = getFirebaseRuntime();
                    const uid =
                      runtime.status === 'ready' ? runtime.auth.currentUser?.uid : undefined;
                    if (!uid) {
                      throw new Error(
                        'Sign in via Settings before remote publication. Local use remains available.',
                      );
                    }
                    // Disposable QA publish: public discovery + labeled title; no private photos.
                    const source = draft.synthesizedCard!;
                    const publishSkill = {
                      ...source,
                      title: source.title.startsWith('TOT QA TEST')
                        ? source.title
                        : `TOT QA TEST — ${source.title}`,
                      visibility: 'public' as const,
                      publicationStatus: 'in_review' as const,
                      description: `${source.description}\n\n[ENGINEERING QA] Synthetic/operator-reviewed test skill — not independent human-expert validation.`,
                      steps: source.steps.map((step) => ({
                        ...step,
                        correctExamples: step.correctExamples.map(
                          ({ localAssetKey: _omit, ...ex }) => ex,
                        ),
                        incorrectExamples: step.incorrectExamples.map(
                          ({ localAssetKey: _omit, ...ex }) => ex,
                        ),
                      })),
                    };
                    const previewPayload = {
                      skillId: publishSkill.id,
                      contentVersion: publishSkill.contentVersion,
                      title: publishSkill.title,
                      visibility: publishSkill.visibility,
                      photographsIncluded: false,
                      practiceDataIncluded: false,
                      consentSubject: 'skill_card_remote_publication',
                    };
                    setPayloadPreview(JSON.stringify(previewPayload, null, 2));
                    const confirmed = window.confirm(
                      `Publication consent (separate from cloud synthesis).\n\nExact shareable payload:\n${JSON.stringify(previewPayload, null, 2)}\n\nAuthorize disposable QA publish to Firestore?`,
                    );
                    if (!confirmed) {
                      setStatusNote('Publication cancelled — consent not granted.');
                      return;
                    }
                    const consent = await createPublicationConsent({
                      skill: publishSkill,
                      authorId: uid,
                    });
                    const result = await publishSkillToFirestore({
                      skill: publishSkill,
                      publicationConsentId: consent.id,
                    });
                    setStatusNote(
                      `Published metadata to Firestore: ${result.skillId} / ${result.versionId}. Private photographs were not included.`,
                    );
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Publication failed');
                  } finally {
                    setBusy(false);
                  }
                })();
              }}
            >
              Publish metadata to Firestore
            </button>
            <button
              type="button"
              disabled={busy || !draft.cardHumanApproved}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--surface)] px-4 py-2 text-sm disabled:opacity-60"
              onClick={() => {
                void (async () => {
                  setBusy(true);
                  setError(null);
                  try {
                    const { unpublishSkillFromFirestore } =
                      await import('../services/firestore/skills-repository');
                    await unpublishSkillFromFirestore(draft.synthesizedCard!.id);
                    setStatusNote(
                      `Unpublished ${draft.synthesizedCard!.id} from Community Library (versions retained).`,
                    );
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Unpublish failed');
                  } finally {
                    setBusy(false);
                  }
                })();
              }}
            >
              Unpublish from Community
            </button>
          </div>
          {payloadPreview && draft.stage === 'transfer' ? (
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.18em] text-[var(--gold)]">
                Last publication payload preview
              </p>
              <pre className="max-h-48 overflow-auto rounded-xl bg-[var(--obsidian)] p-4 text-xs text-[var(--ivory)]">
                {payloadPreview}
              </pre>
            </div>
          ) : null}
          {draft.cardHumanApproved ? (
            <p className="inline-flex items-center gap-2 text-sm text-[var(--success)]">
              <Check size={16} /> Saved locally as human-approved
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

function Field(props: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block text-sm">
      <span className="muted">{props.label}</span>
      <input
        className="mt-1 w-full rounded-xl border border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-white/70 px-3 py-2"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </label>
  );
}

function ExampleColumn(props: {
  title: string;
  tone: 'success' | 'danger';
  examples: ContrastiveExample[];
  previewUrls: Record<string, string>;
  onUpload: (file: File | null) => void;
  onRemove: (example: ContrastiveExample) => void;
  onNote: (
    example: ContrastiveExample,
    field: 'expertExplanation' | 'commonMistake' | 'visualDetails' | 'expectedResult',
    value: string,
  ) => void;
}) {
  const color = props.tone === 'success' ? 'var(--success)' : 'var(--danger)';
  return (
    <div className="panel rounded-2xl p-4 space-y-3">
      <h3 className="font-display text-2xl" style={{ color }}>
        {props.title}
      </h3>
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--surface)] px-3 py-2 text-xs">
        <Upload size={14} />
        Upload or capture
        <input
          type="file"
          accept="image/jpeg,image/png"
          capture="environment"
          className="sr-only"
          onChange={(e) => props.onUpload(e.target.files?.[0] ?? null)}
        />
      </label>
      <p className="text-xs muted">JPEG/PNG · max 5 MB · resized client-side before inference</p>
      {props.examples.map((ex) => (
        <article key={ex.id} className="rounded-xl bg-[var(--surface)] p-3 space-y-2">
          {props.previewUrls[ex.id] ? (
            <img
              src={props.previewUrls[ex.id]}
              alt={`${props.title} preview`}
              className="max-h-48 w-full rounded-lg object-cover"
            />
          ) : (
            <p className="text-xs muted">No preview</p>
          )}
          <p className="text-xs muted">
            {ex.mimeType} · {ex.byteLength ?? 0} bytes · private local asset
          </p>
          <input
            className="w-full rounded-lg border border-[color-mix(in_srgb,var(--gold)_30%,transparent)] bg-white/70 px-2 py-1 text-xs"
            placeholder="Expert explanation"
            value={ex.expertExplanation ?? ''}
            onChange={(e) => props.onNote(ex, 'expertExplanation', e.target.value)}
          />
          <input
            className="w-full rounded-lg border border-[color-mix(in_srgb,var(--gold)_30%,transparent)] bg-white/70 px-2 py-1 text-xs"
            placeholder={props.tone === 'danger' ? 'Common mistake' : 'Expected result'}
            value={props.tone === 'danger' ? (ex.commonMistake ?? '') : (ex.expectedResult ?? '')}
            onChange={(e) =>
              props.onNote(
                ex,
                props.tone === 'danger' ? 'commonMistake' : 'expectedResult',
                e.target.value,
              )
            }
          />
          <button
            type="button"
            className="inline-flex items-center gap-1 text-xs text-[var(--danger)]"
            onClick={() => props.onRemove(ex)}
          >
            <Trash2 size={12} /> Remove
          </button>
        </article>
      ))}
    </div>
  );
}
