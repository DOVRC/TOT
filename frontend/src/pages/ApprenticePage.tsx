import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LoaderCircle, Upload } from 'lucide-react';
import { origamiCraneFixture } from '../domain/fixtures/origami-crane';
import { precisionDiagonalFoldSkillFixture } from '../domain/fixtures/precision-diagonal-fold-skill';
import type { PracticeFeedback, Skill } from '../domain/schemas';
import { SkillCardViewer } from '../features/master-studio/SkillCardViewer';
import { InferenceMeta } from '../features/master-studio/InferenceMeta';
import {
  runPrivateCriterionAssessment,
  storePracticePhotograph,
} from '../services/apprentice';
import {
  getSkillById,
  listDownloadedSkills,
  upsertDownloadedSkill,
} from '../services/persistence/db';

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

  useEffect(() => {
    void (async () => {
      await upsertDownloadedSkill(origamiCraneFixture, true);
      await upsertDownloadedSkill(precisionDiagonalFoldSkillFixture, true);
      const skills = await listDownloadedSkills();
      setCatalog(skills);
      if (skillId) {
        const found = await getSkillById(skillId);
        setSkill(found ?? precisionDiagonalFoldSkillFixture);
      } else {
        const preferred =
          skills.find((s) => s.id === precisionDiagonalFoldSkillFixture.id) ??
          skills[0] ??
          precisionDiagonalFoldSkillFixture;
        setSkill(preferred);
      }
      setStepIndex(0);
      setFeedback(null);
      setPreviewUrl(null);
      setError(null);
    })();
  }, [skillId]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const title = useMemo(() => skill?.title ?? 'Skill Card', [skill]);
  const activeStep = skill?.steps[stepIndex];

  async function onPracticePhoto(file: File | null) {
    if (!file || !skill || !activeStep) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const stored = await storePracticePhotograph(file);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(file));
      const result = await runPrivateCriterionAssessment({
        skill,
        step: activeStep,
        localPhotoKey: stored.localPhotoKey,
        mimeType: stored.mimeType,
        byteLength: stored.byteLength,
      });
      setFeedback(result.feedback);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Private assessment failed');
    } finally {
      setBusy(false);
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
          Practice privately with on-device photographs. Assessment uses{' '}
          <code>apprentice.private_criterion_assessment</code> with{' '}
          <strong>ONLY_ON_DEVICE</strong> — no cloud fallback. Fixture Skill Cards are labeled and
          are not cloud-synthesized Gemini outputs.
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
          }}
        />
      </section>

      {activeStep ? (
        <section className="panel space-y-4 rounded-2xl p-6">
          <h2 className="font-display text-3xl">Private practice assessment</h2>
          <p className="text-sm muted">
            Upload a JPEG/PNG of your attempt for step <strong>{activeStep.title}</strong>. The
            photograph stays in IndexedDB on this device (<code>neverSync</code>).
          </p>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--surface)] px-3 py-2 text-xs">
            {busy ? <LoaderCircle className="animate-spin" size={14} /> : <Upload size={14} />}
            Upload practice photograph
            <input
              type="file"
              accept="image/jpeg,image/png"
              capture="environment"
              className="sr-only"
              disabled={busy}
              onChange={(e) => void onPracticePhoto(e.target.files?.[0] ?? null)}
            />
          </label>
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Practice photograph preview"
              className="max-h-56 rounded-xl object-cover"
            />
          ) : null}
          {error ? (
            <p className="rounded-xl bg-[color-mix(in_srgb,var(--danger)_12%,transparent)] px-3 py-2 text-sm">
              {error}
            </p>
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
              <p className="text-sm">
                Overall: <strong>{feedback.overallStatus}</strong>
                {feedback.insufficientEvidence ? ' · abstention / insufficient evidence' : ''}
              </p>
              <ul className="space-y-2">
                {feedback.criterionObservations.map((row) => (
                  <li key={row.criterionId} className="rounded-xl bg-[var(--surface)] p-3 text-sm">
                    <p className="font-medium">{row.status}</p>
                    <p className="muted mt-1">{row.observation}</p>
                    <p className="text-xs muted mt-1">criterionId: {row.criterionId}</p>
                  </li>
                ))}
              </ul>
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
