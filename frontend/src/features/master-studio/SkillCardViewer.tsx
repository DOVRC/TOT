import type { Skill } from '../../domain/schemas';
import { EvidencePassportPanel } from '../skills/EvidencePassportPanel';

export function SkillCardViewer(props: {
  skill: Skill;
  activeStepIndex?: number;
  onStepChange?: (index: number) => void;
  editable?: boolean;
  onEditField?: (path: string, value: string) => void;
  /** When true, passport emphasizes public-surface privacy wording. */
  publicSurface?: boolean;
  showEvidencePassport?: boolean;
}) {
  const index = props.activeStepIndex ?? 0;
  const step = props.skill.steps[index];
  const showPassport = props.showEvidencePassport !== false;

  return (
    <article className="space-y-4">
      <header className="space-y-2">
        <p className="text-xs uppercase tracking-[0.18em] text-[var(--gold)]">
          {props.skill.category}
        </p>
        <h2 className="font-display text-3xl">{props.skill.title}</h2>
        <p className="text-sm muted leading-relaxed">{props.skill.description}</p>
        <div className="flex flex-wrap gap-3 text-xs muted">
          <span>{props.skill.difficulty}</span>
          <span>{props.skill.estimatedDurationMinutes} min</span>
          <span>v{props.skill.contentVersion}</span>
          <span>
            {props.skill.humanApprovedAt
              ? 'Human-approved (local)'
              : props.skill.publicationStatus === 'draft'
                ? 'Draft — not published'
                : props.skill.publicationStatus}
          </span>
          <span>
            {props.skill.remotePublished ? 'Remotely published' : 'Not remotely published'}
          </span>
        </div>
      </header>

      {props.skill.learningObjectives.length > 0 ? (
        <section>
          <h3 className="text-sm font-medium">Learning objectives</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm muted">
            {props.skill.learningObjectives.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {props.skill.steps.map((s, i) => (
          <button
            key={s.id}
            type="button"
            className={[
              'rounded-lg px-3 py-1.5 text-xs',
              i === index
                ? 'bg-[var(--obsidian)] text-[var(--ivory)]'
                : 'bg-[var(--surface)] hover:bg-[var(--surface-strong)]',
            ].join(' ')}
            onClick={() => props.onStepChange?.(i)}
          >
            Step {i + 1}
          </button>
        ))}
      </div>

      {step ? (
        <section className="space-y-3 rounded-2xl bg-[var(--surface)] p-4">
          <h3 className="font-display text-2xl">{step.title}</h3>
          <p className="text-sm leading-relaxed">{step.instructions}</p>

          <div>
            <h4 className="text-sm font-medium">Acceptance criteria</h4>
            <ul className="mt-2 space-y-2">
              {step.acceptanceCriteria.map((c) => (
                <li
                  key={c.id}
                  className="rounded-xl bg-[color-mix(in_srgb,white_55%,transparent)] p-3 text-sm"
                >
                  <p className="font-medium">{c.description}</p>
                  <p className="mt-1 muted">{c.observableEvidence}</p>
                  <p className="mt-1 text-xs">
                    {c.expertApproved ? 'Expert-approved' : 'Suggested — unapproved'}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          {step.commonMistakes.length > 0 ? (
            <div>
              <h4 className="text-sm font-medium">Common mistakes</h4>
              <ul className="mt-1 list-disc pl-5 text-sm muted">
                {step.commonMistakes.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {step.progressiveHints.length > 0 ? (
            <div>
              <h4 className="text-sm font-medium">Corrective hints</h4>
              <ul className="mt-1 list-disc pl-5 text-sm muted">
                {step.progressiveHints.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-[color-mix(in_srgb,var(--success)_35%,transparent)] bg-[color-mix(in_srgb,var(--success)_8%,transparent)] p-3">
              <h4 className="text-sm font-medium text-[var(--success)]">Correct references</h4>
              <ul className="mt-2 space-y-1 text-sm">
                {step.correctExamples.map((ex) => (
                  <li key={ex.id}>{ex.caption}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-[color-mix(in_srgb,var(--danger)_8%,transparent)] p-3">
              <h4 className="text-sm font-medium text-[var(--danger)]">Incorrect references</h4>
              <ul className="mt-2 space-y-1 text-sm">
                {step.incorrectExamples.map((ex) => (
                  <li key={ex.id}>{ex.caption}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}

      {showPassport ? (
        <EvidencePassportPanel
          skill={props.skill}
          publicSurface={props.publicSurface}
          compact
        />
      ) : null}
    </article>
  );
}
