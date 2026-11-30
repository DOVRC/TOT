import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { origamiCraneFixture } from '../domain/fixtures/origami-crane';
import { SkillCardViewer } from '../features/master-studio/SkillCardViewer';
import { getSkillById, listDownloadedSkills, upsertDownloadedSkill } from '../services/persistence/db';
import type { Skill } from '../domain/schemas';

export function ApprenticePage() {
  const [params] = useSearchParams();
  const skillId = params.get('skillId');
  const [skill, setSkill] = useState<Skill | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [catalog, setCatalog] = useState<Skill[]>([]);

  useEffect(() => {
    void (async () => {
      await upsertDownloadedSkill(origamiCraneFixture, true);
      const skills = await listDownloadedSkills();
      setCatalog(skills);
      if (skillId) {
        const found = await getSkillById(skillId);
        setSkill(found ?? origamiCraneFixture);
      } else {
        setSkill(skills[0] ?? origamiCraneFixture);
      }
      setStepIndex(0);
    })();
  }, [skillId]);

  const title = useMemo(() => skill?.title ?? 'Skill Card', [skill]);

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
          Browse approved instructions and observable criteria. Private learner assessment with
          on-device photographs arrives in Phase 3 — this viewer does not simulate assessment
          results.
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
            }
          }}
        >
          {catalog.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
      </label>

      <section className="panel rounded-2xl p-6">
        <SkillCardViewer
          skill={skill}
          activeStepIndex={stepIndex}
          onStepChange={setStepIndex}
        />
      </section>

      <p className="text-sm muted">
        Need to create a skill?{' '}
        <Link className="underline" to="/master-studio">
          Open Master Studio
        </Link>
      </p>
    </div>
  );
}
