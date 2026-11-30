import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LoaderCircle, Upload } from 'lucide-react';
import {
  assessImageQualityDeterministic,
  buildAdaptiveProgressReport,
  buildCaptureInstructions,
  sampleMeanLuminance,
  type AdaptiveProgressReport,
  type ImageQualityReport,
} from '../domain/adaptive-learning';
import { origamiCraneFixture } from '../domain/fixtures/origami-crane';
import { precisionDiagonalFoldSkillFixture } from '../domain/fixtures/precision-diagonal-fold-skill';
import type { CriterionAssessmentStatus, PracticeFeedback, Skill } from '../domain/schemas';
import { AdaptiveProgressPanel } from '../features/apprentice/AdaptiveProgressPanel';
import { SkillCardViewer } from '../features/master-studio/SkillCardViewer';
import { InferenceMeta } from '../features/master-studio/InferenceMeta';
import {
  compareAttempts,
  deletePracticePhotograph,
  explainPublicSkillCard,
  listAttemptHistory,
  recordManualPracticeAssessment,
  runPrivateCriterionAssessment,
  storePracticePhotograph,
  type AttemptComparison,
  type AttemptHistoryEntry,
  type SkillExplanation,
} from '../services/apprentice';
import { detectLocalModelAvailability } from '../services/inference/capability';
import { formatInferenceUserError } from '../services/inference/app-check-errors';
import {
  getSkillById,
  listDownloadedSkills,
  upsertDownloadedSkill,
} from '../services/persistence/db';
import type { InferenceSource } from '../domain/schemas';

type ManualMarks = Record<string, CriterionAssessmentStatus>;

/** Clearly labeled synthetic engineering fixtures — not real learner photographs. */
const SYNTHETIC_QA_FIXTURES = [
  {
    id: 'qa-correct-diagonal',
    label: 'SYNTHETIC QA: correct diagonal',
    path: '/fixtures/qa-synthetic/qa-correct-diagonal.png',
  },
  {
    id: 'qa-incorrect-skew',
    label: 'SYNTHETIC QA: incorrect skew',
    path: '/fixtures/qa-synthetic/qa-incorrect-skew.png',
  },
  {
    id: 'qa-misaligned-corners',
    label: 'SYNTHETIC QA: misaligned corners',
    path: '/fixtures/qa-synthetic/qa-misaligned-corners.png',
  },
  {
    id: 'qa-uneven-edges',
    label: 'SYNTHETIC QA: uneven edges',
    path: '/fixtures/qa-synthetic/qa-uneven-edges.png',
  },
  {
    id: 'qa-obscured',
    label: 'SYNTHETIC QA: obscured evidence',
    path: '/fixtures/qa-synthetic/qa-obscured.png',
  },
  {
    id: 'qa-blurred',
    label: 'SYNTHETIC QA: blurred',
    path: '/fixtures/qa-synthetic/qa-blurred.png',
  },
  {
    id: 'qa-unrelated-object',
    label: 'SYNTHETIC QA: unrelated object',
    path: '/fixtures/qa-synthetic/qa-unrelated-object.png',
  },
] as const;

export function ApprenticePage() {
  const [params] = useSearchParams();
  const skillId = params.get('skillId');
  const [skill, setSkill] = useState<Skill | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [catalog, setCatalog] = useState<Skill[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<PracticeFeedback | null>(null);
  const [history, setHistory] = useState<AttemptHistoryEntry[]>([]);
  const [comparison, setComparison] = useState<AttemptComparison | null>(null);
  const [nanoStatus, setNanoStatus] = useState<string>('unknown');
  const [manualMode, setManualMode] = useState(false);
  const [manualMarks, setManualMarks] = useState<ManualMarks>({});
  const [qaFixtureId, setQaFixtureId] = useState<string>(SYNTHETIC_QA_FIXTURES[0].id);
  const [lastPhotoKey, setLastPhotoKey] = useState<string | null>(null);
  const [askQuestion, setAskQuestion] = useState('Why does this step matter?');
  const [askBusy, setAskBusy] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [askResult, setAskResult] = useState<SkillExplanation | null>(null);
  const [askSource, setAskSource] = useState<InferenceSource | null>(null);
  const [askLatency, setAskLatency] = useState<number | null>(null);
  const [imageQuality, setImageQuality] = useState<ImageQualityReport | null>(null);

  async function refreshHistory(nextSkill: Skill, nextStepId: string) {
    const entries = await listAttemptHistory(nextSkill.id, nextStepId);
    setHistory(entries);
  }

  useEffect(() => {
    void (async () => {
      await upsertDownloadedSkill(origamiCraneFixture, true);
      await upsertDownloadedSkill(precisionDiagonalFoldSkillFixture, true);
      const skills = await listDownloadedSkills();
      setCatalog(skills);
      const preferred =
        (skillId
          ? ((await getSkillById(skillId)) ?? skills.find((s) => s.id === skillId) ?? null)
          : null) ??
        skills.find((s) => s.id === precisionDiagonalFoldSkillFixture.id) ??
        skills[0] ??
        precisionDiagonalFoldSkillFixture;
      setSkill(preferred);
      setStepIndex(0);
      setFeedback(null);
      setPreviewUrl(null);
      setError(null);
      setComparison(null);
      await refreshHistory(preferred, preferred.steps[0]?.id ?? '');
      const availability = await detectLocalModelAvailability();
      setNanoStatus(availability.status);
      if (
        availability.status === 'unavailable' ||
        availability.status === 'unsupported_browser' ||
        availability.status === 'initialization_failure'
      ) {
        setManualMode(true);
      }
    })();
  }, [skillId]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const title = useMemo(() => skill?.title ?? 'Skill Card', [skill]);
  const activeStep = skill?.steps[stepIndex];

  const captureInstructions = useMemo(
    () => (activeStep ? buildCaptureInstructions(activeStep) : []),
    [activeStep],
  );

  const adaptiveReport: AdaptiveProgressReport | null = useMemo(() => {
    if (!skill || !activeStep) return null;
    return buildAdaptiveProgressReport({ skill, step: activeStep, history });
  }, [skill, activeStep, history]);

  async function onPracticePhoto(file: File | null) {
    if (!file || !skill || !activeStep) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    setComparison(null);
    setImageQuality(null);
    try {
      const bitmap = await createImageBitmap(file);
      let meanLuminance: number | undefined;
      try {
        meanLuminance = await sampleMeanLuminance(bitmap);
      } catch {
        meanLuminance = undefined;
      }
      const quality = assessImageQualityDeterministic({
        width: bitmap.width,
        height: bitmap.height,
        meanLuminance,
      });
      bitmap.close();
      setImageQuality(quality);
      if (!quality.ok && !manualMode) {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setPreviewUrl(URL.createObjectURL(file));
        setError(
          `Image quality check failed (not a technique judgment): ${quality.issues
            .filter((i) => i.severity === 'FAIL')
            .map((i) => i.message)
            .join(' ')}`,
        );
        return;
      }

      const stored = await storePracticePhotograph(file);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(file));
      setLastPhotoKey(stored.localPhotoKey);

      if (manualMode) {
        const marks = activeStep.acceptanceCriteria
          .filter((c) => c.expertApproved && !c.unverifiable)
          .map((c) => ({
            criterionId: c.id,
            status: (manualMarks[c.id] ?? 'INSUFFICIENT_EVIDENCE') as CriterionAssessmentStatus,
            observation: manualMarks[c.id]
              ? `Learner marked ${manualMarks[c.id]}`
              : 'No mark provided',
          }));
        const result = await recordManualPracticeAssessment({
          skill,
          step: activeStep,
          localPhotoKey: stored.localPhotoKey,
          mimeType: stored.mimeType,
          byteLength: stored.byteLength,
          marks,
        });
        setFeedback(result.feedback);
        const prior = history[0]?.feedback;
        if (prior) setComparison(compareAttempts(prior, result.feedback));
        await refreshHistory(skill, activeStep.id);
        return;
      }

      const result = await runPrivateCriterionAssessment({
        skill,
        step: activeStep,
        localPhotoKey: stored.localPhotoKey,
        mimeType: stored.mimeType,
        byteLength: stored.byteLength,
      });
      setFeedback(result.feedback);
      const prior = history[0]?.feedback;
      if (prior) setComparison(compareAttempts(prior, result.feedback));
      await refreshHistory(skill, activeStep.id);
    } catch (err) {
      setError(formatInferenceUserError(err));
    } finally {
      setBusy(false);
    }
  }

  async function onRetryLastAssessment() {
    if (!lastPhotoKey || !skill || !activeStep || busy) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    setComparison(null);
    try {
      const result = await runPrivateCriterionAssessment({
        skill,
        step: activeStep,
        localPhotoKey: lastPhotoKey,
      });
      setFeedback(result.feedback);
      const prior = history[0]?.feedback;
      if (prior) setComparison(compareAttempts(prior, result.feedback));
      await refreshHistory(skill, activeStep.id);
    } catch (err) {
      setError(formatInferenceUserError(err));
    } finally {
      setBusy(false);
    }
  }

  async function onDeleteLastPhoto() {
    if (!lastPhotoKey) return;
    await deletePracticePhotograph(lastPhotoKey);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setLastPhotoKey(null);
  }

  async function onLoadSyntheticQaFixture() {
    const fixture = SYNTHETIC_QA_FIXTURES.find((f) => f.id === qaFixtureId);
    if (!fixture) return;
    try {
      const response = await fetch(fixture.path);
      if (!response.ok) throw new Error(`Fixture fetch failed (${response.status})`);
      const blob = await response.blob();
      const file = new File([blob], `${fixture.id}.png`, { type: blob.type || 'image/png' });
      await onPracticePhoto(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Synthetic QA fixture load failed');
    }
  }

  if (!skill) {
    return (
      <div className="mx-auto max-w-4xl animate-fade-rise">
        <p className="muted">Loading Skill Card…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl animate-fade-rise space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.22em] text-[var(--gold)]">Apprentice Mode</p>
        <h1 className="font-display mt-2 text-4xl">{title}</h1>
        <p className="mt-3 muted max-w-2xl">
          Practice privately with on-device photographs. Visual assessment stays{' '}
          <strong>ONLY_ON_DEVICE</strong> with no cloud fallback. Ask TOT can clarify approved Skill
          Card text using <strong>PREFER_ON_DEVICE</strong> on public fields only. On-device
          judgments are assistive — not a certified accuracy guarantee.
        </p>
      </header>

      <label className="block text-sm">
        <span className="muted">Open Skill Card</span>
        <select
          className="mt-1 w-full rounded-xl border border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-white/70 px-3 py-2"
          value={skill.id}
          onChange={(e) => {
            const next = catalog.find((s) => s.id === e.target.value);
            if (next) {
              setSkill(next);
              setStepIndex(0);
              setFeedback(null);
              setError(null);
              setComparison(null);
              void refreshHistory(next, next.steps[0]?.id ?? '');
            }
          }}
        >
          {catalog.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
              {(s as { fixture?: boolean }).fixture ? ' (fixture)' : ''}
            </option>
          ))}
        </select>
      </label>

      <section className="panel rounded-2xl p-6">
        <SkillCardViewer
          skill={skill}
          activeStepIndex={stepIndex}
          onStepChange={(index) => {
            setStepIndex(index);
            setFeedback(null);
            setError(null);
            setComparison(null);
            const step = skill.steps[index];
            if (step) void refreshHistory(skill, step.id);
          }}
        />
      </section>

      <section className="panel space-y-4 rounded-2xl p-6">
        <h2 className="font-display text-3xl">Ask TOT</h2>
        <p className="text-sm muted">
          Contextual clarifications on approved Skill Card text — not an open chatbot. Public fields
          only; never practice photos or attempt history. Mode <code>PREFER_ON_DEVICE</code>; cloud
          success is not claimed until runtime-verified.
        </p>
        <div className="flex flex-wrap gap-2">
          {[
            'Why does this step matter?',
            'Simplify the instructions for this step.',
            'What does a satisfied acceptance criterion look like?',
          ].map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              className="rounded-lg bg-[var(--surface)] px-3 py-1.5 text-xs"
              onClick={() => setAskQuestion(suggestion)}
            >
              {suggestion}
            </button>
          ))}
        </div>
        <textarea
          className="w-full rounded-xl border border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-white/70 px-3 py-2 text-sm"
          rows={3}
          value={askQuestion}
          onChange={(e) => setAskQuestion(e.target.value)}
          aria-label="Ask TOT question"
        />
        <button
          type="button"
          className="btn-secondary text-sm"
          disabled={askBusy}
          onClick={() => {
            void (async () => {
              setAskBusy(true);
              setAskError(null);
              setAskResult(null);
              setAskSource(null);
              setAskLatency(null);
              try {
                const { explanation, meta } = await explainPublicSkillCard({
                  skill,
                  question: askQuestion,
                  focus: activeStep?.title,
                });
                setAskResult(explanation);
                setAskSource(meta.actualSource);
                setAskLatency(meta.latencyMs);
              } catch (err) {
                setAskError(formatInferenceUserError(err));
              } finally {
                setAskBusy(false);
              }
            })();
          }}
        >
          {askBusy ? (
            <span className="inline-flex items-center gap-2">
              <LoaderCircle className="animate-spin" size={16} /> Asking on-device (may take a
              while)…
            </span>
          ) : (
            'Ask about this Skill Card'
          )}
        </button>
        {askBusy ? (
          <p className="text-xs muted">
            Waiting for a real model response. No fake progress bar — local inference often takes
            10–40 seconds.
          </p>
        ) : null}
        {askError ? <p className="text-sm text-red-800">{askError}</p> : null}
        {askResult ? (
          <div className="space-y-2 rounded-xl bg-[var(--surface)] p-4 text-sm">
            <p>{askResult.explanation}</p>
            {askResult.caveats.length > 0 ? (
              <ul className="list-disc pl-5 muted">
                {askResult.caveats.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            ) : null}
            <InferenceMeta
              requestedMode="PREFER_ON_DEVICE"
              actualSource={askSource ?? 'UNKNOWN'}
              latencyMs={askLatency ?? undefined}
              classification="PUBLIC"
            />
          </div>
        ) : null}
      </section>

      {activeStep ? (
        <section className="panel space-y-4 rounded-2xl p-6">
          <h2 className="font-display text-3xl">Private practice assessment</h2>
          <p className="text-sm muted">
            Upload a JPEG/PNG of your attempt for step <strong>{activeStep.title}</strong>. The
            photograph stays in IndexedDB on this device (<code>neverSync</code>).
          </p>
          <AdaptiveProgressPanel
            report={adaptiveReport}
            captureInstructions={captureInstructions}
            imageQuality={imageQuality}
          />
          <p className="text-xs muted">
            Insufficient evidence is not a pass. If required landmarks are obscured, recapture
            rather than forcing an assessment. Image-quality checks are not technique judgments.
          </p>
          <p className="text-xs muted">
            Gemini Nano / Prompt API status: <strong>{nanoStatus}</strong>
          </p>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={manualMode}
              onChange={(e) => setManualMode(e.target.checked)}
            />
            Manual practice mode (no model inference — self-mark criteria; never claims ON_DEVICE
            success)
          </label>
          {manualMode ? (
            <div className="space-y-2 rounded-xl bg-[var(--surface)] p-3 text-sm">
              <p className="font-medium">Self-mark criteria before upload</p>
              {activeStep.acceptanceCriteria
                .filter((c) => c.expertApproved && !c.unverifiable)
                .map((c) => (
                  <label key={c.id} className="block">
                    <span className="muted">{c.description}</span>
                    <select
                      className="mt-1 w-full rounded-lg border px-2 py-1"
                      value={manualMarks[c.id] ?? 'INSUFFICIENT_EVIDENCE'}
                      onChange={(e) =>
                        setManualMarks((prev) => ({
                          ...prev,
                          [c.id]: e.target.value as CriterionAssessmentStatus,
                        }))
                      }
                    >
                      <option value="SATISFIED">SATISFIED</option>
                      <option value="NOT_SATISFIED">NOT_SATISFIED</option>
                      <option value="INSUFFICIENT_EVIDENCE">INSUFFICIENT_EVIDENCE</option>
                      <option value="NOT_APPLICABLE">NOT_APPLICABLE</option>
                    </select>
                  </label>
                ))}
            </div>
          ) : null}
          <div className="flex flex-wrap items-end gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--ink)] px-3 py-2 text-xs text-[var(--ivory)]">
              {busy ? <LoaderCircle className="animate-spin" size={14} /> : <Upload size={14} />}
              {busy ? 'Assessing on-device…' : 'Upload practice photograph'}
              <input
                type="file"
                accept="image/jpeg,image/png"
                capture="environment"
                className="sr-only"
                disabled={busy}
                onChange={(e) => void onPracticePhoto(e.target.files?.[0] ?? null)}
              />
            </label>
            <label className="block text-xs">
              <span className="muted">Engineering synthetic fixtures (not learner photos)</span>
              <select
                className="mt-1 block min-w-[14rem] rounded-xl border border-[color-mix(in_srgb,var(--gold)_35%,transparent)] bg-white/70 px-2 py-2"
                value={qaFixtureId}
                disabled={busy}
                onChange={(e) => setQaFixtureId(e.target.value)}
              >
                {SYNTHETIC_QA_FIXTURES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="rounded-xl border border-[color-mix(in_srgb,var(--gold)_40%,transparent)] bg-white/80 px-3 py-2 text-xs"
              disabled={busy}
              onClick={() => void onLoadSyntheticQaFixture()}
            >
              Assess synthetic QA fixture
            </button>
          </div>
          {busy ? (
            <p className="text-xs muted" aria-live="polite">
              On-device visual assessment is running. Typical duration 10–40 seconds. Results appear
              only when the model finishes — no simulated progress.
            </p>
          ) : null}
          {previewUrl ? (
            <div className="space-y-2">
              <img
                src={previewUrl}
                alt="Practice photograph preview"
                className="max-h-56 rounded-xl object-cover"
              />
              <button
                type="button"
                className="text-xs underline muted"
                onClick={() => void onDeleteLastPhoto()}
              >
                Delete private photograph from this device
              </button>
            </div>
          ) : null}
          {error ? (
            <div className="space-y-2 rounded-xl bg-[color-mix(in_srgb,var(--danger)_12%,transparent)] px-3 py-2 text-sm">
              <p>{error}</p>
              {lastPhotoKey && previewUrl && !manualMode ? (
                <button
                  type="button"
                  className="btn-secondary text-xs"
                  disabled={busy}
                  onClick={() => void onRetryLastAssessment()}
                >
                  Retry assessment with the same private photograph
                </button>
              ) : null}
            </div>
          ) : null}
          {feedback ? (
            <div className="space-y-3">
              <InferenceMeta
                requestedMode={feedback.requestedMode}
                actualSource={feedback.inferenceSource}
                latencyMs={feedback.latencyMs}
                classification={feedback.classification}
                privateDataLeftDevice={feedback.privateDataLeftDevice}
                humanAuthorizationRequired={false}
                validationStatus="passed"
              />
              {manualMode || feedback.inferenceSource === 'UNKNOWN' ? (
                <p className="text-xs muted">
                  Manual / non-model assessment — inferenceSource is UNKNOWN by design.
                </p>
              ) : null}
              <p
                className={`rounded-xl px-4 py-3 text-base font-medium ${
                  feedback.overallStatus === 'pass'
                    ? 'bg-[color-mix(in_srgb,var(--success)_16%,transparent)]'
                    : feedback.overallStatus === 'needs_work'
                      ? 'bg-[color-mix(in_srgb,var(--danger)_14%,transparent)]'
                      : 'bg-[var(--surface)]'
                }`}
              >
                Overall:{' '}
                <strong className="uppercase tracking-wide">{feedback.overallStatus}</strong>
                {feedback.insufficientEvidence ? ' · abstention / insufficient evidence' : ''}
              </p>
              <ul className="space-y-2">
                {feedback.criterionObservations.map((row) => (
                  <li
                    key={row.criterionId}
                    className={`rounded-xl border-l-4 p-3 text-sm ${
                      row.status === 'SATISFIED'
                        ? 'border-[var(--success)] bg-[color-mix(in_srgb,var(--success)_10%,transparent)]'
                        : row.status === 'NOT_SATISFIED'
                          ? 'border-[var(--danger)] bg-[color-mix(in_srgb,var(--danger)_10%,transparent)]'
                          : 'border-[var(--gold)] bg-[var(--surface)]'
                    }`}
                  >
                    <p className="font-medium tracking-wide">{row.status}</p>
                    <p className="mt-1">{row.observation}</p>
                    {row.supportingObservation ? (
                      <p className="muted mt-1 text-xs">
                        Evidence: {row.evidenceAvailability ?? '—'} · {row.supportingObservation}
                        {row.invariantAdjusted ? ' · adjusted by invariants' : ''}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
              {feedback.overallStatus === 'abstain' ? (
                <div className="rounded-xl bg-[var(--surface)] p-3 text-sm">
                  <p className="font-medium">Recapture suggestions</p>
                  <ul className="mt-1 list-disc pl-5 muted">
                    {[
                      ...new Set(
                        activeStep.acceptanceCriteria.flatMap((c) => c.recaptureSuggestions ?? []),
                      ),
                    ].map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                  <p className="text-xs muted mt-2">
                    Previous attempts remain in local history. Upload a clearer photo to retry.
                  </p>
                </div>
              ) : null}
              {feedback.suggestedCorrections.length > 0 ? (
                <div className="rounded-xl bg-[var(--surface)] p-3 text-sm">
                  <p className="font-medium">Suggested corrections</p>
                  <ul className="mt-1 list-disc pl-5 muted">
                    {feedback.suggestedCorrections.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {feedback.progressiveHintsShown.length > 0 ? (
                <div className="rounded-xl bg-[var(--surface)] p-3 text-sm">
                  <p className="font-medium">Progressive hints</p>
                  <ul className="mt-1 list-disc pl-5 muted">
                    {feedback.progressiveHintsShown.map((hint) => (
                      <li key={hint}>{hint}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}

          {comparison ? (
            <div className="rounded-xl bg-[var(--surface)] p-3 text-sm space-y-2">
              <p className="font-medium">Improvement vs previous attempt</p>
              <p className="muted">
                Resolved: {comparison.resolvedCriterionIds.join(', ') || 'none'} · Still unresolved:{' '}
                {comparison.unresolvedCriterionIds.join(', ') || 'none'}
              </p>
              <ul className="space-y-1">
                {comparison.deltas.map((d) => (
                  <li key={d.criterionId} className="text-xs">
                    {d.criterionId}: {d.previous ?? '—'} → {d.current ?? '—'}
                    {d.improved ? ' (improved)' : ''}
                    {d.regressed ? ' (regressed)' : ''}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {history.length > 0 ? (
            <div className="rounded-xl bg-[var(--surface)] p-3 text-sm">
              <p className="font-medium">Attempt history (this step, local)</p>
              <ul className="mt-2 space-y-1 muted text-xs">
                {history.slice(0, 8).map((entry) => (
                  <li key={entry.attempt.id}>
                    {entry.attempt.createdAt} · {entry.feedback?.overallStatus ?? 'no feedback'} ·{' '}
                    {entry.feedback?.inferenceSource ?? '—'} · {entry.feedback?.latencyMs ?? 0} ms
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      <p className="text-sm muted">
        Need to create a skill?{' '}
        <Link className="underline" to="/master-studio">
          Open Master Studio
        </Link>
      </p>
    </div>
  );
}
