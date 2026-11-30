import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function OverviewPage() {
  return (
    <div className="mx-auto max-w-5xl animate-fade-rise space-y-10">
      <header className="space-y-4">
        <p className="text-xs uppercase tracking-[0.22em] text-[var(--gold)]">
          Knowledge beyond words
        </p>
        <h1 className="font-display text-5xl md:text-6xl leading-tight">
          Capture how a skill is done — and how to know it was done well.
        </h1>
        <p className="max-w-2xl text-lg muted leading-relaxed">
          TOT helps experts turn correct and incorrect examples into portable Skill Cards.
          Apprentices practice privately with on-device visual feedback, even when the backend is
          offline.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/apprentice?skillId=fixture-precision-diagonal-fold-v1"
            className="btn-primary inline-flex items-center gap-2 rounded-xl bg-[var(--obsidian)] px-5 py-3 text-sm text-[var(--ivory)]"
          >
            Try TOT — private practice demo
          </Link>
          <Link
            to="/master-studio"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--surface)] px-5 py-3 text-sm"
          >
            Open Master Studio
          </Link>
        </div>
        <p className="text-xs muted max-w-xl">
          No account required for the local demo Skill Card. Practice photos stay on this device.
        </p>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        <Link
          to="/master-studio"
          className="panel rounded-2xl p-6 transition hover:border-[var(--gold)]"
        >
          <p className="text-xs uppercase tracking-[0.18em] muted">Phase 2 workflow</p>
          <h2 className="font-display mt-2 text-3xl">Master Studio</h2>
          <p className="mt-3 muted text-sm leading-relaxed">
            Capture contrastive examples, review on-device observations, authorize cloud synthesis,
            and save portable Skill Cards.
          </p>
          <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium">
            Open Master Studio <ArrowRight size={16} />
          </span>
        </Link>

        <Link
          to="/diagnostics"
          className="panel rounded-2xl p-6 transition hover:border-[var(--gold)]"
        >
          <p className="text-xs uppercase tracking-[0.18em] muted">Hybrid feasibility</p>
          <h2 className="font-display mt-2 text-3xl">AI Diagnostics</h2>
          <p className="mt-3 muted text-sm leading-relaxed">
            Validate Firebase AI Logic cloud, on-device, hybrid, and private visual inference paths.
          </p>
          <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium">
            Open diagnostics <ArrowRight size={16} />
          </span>
        </Link>
      </section>

      <section className="panel rounded-2xl p-6">
        <h2 className="font-display text-2xl">Current product scope</h2>
        <ul className="mt-4 grid gap-2 text-sm muted md:grid-cols-2">
          <li>Master Studio contrastive capture and Skill Card synthesis</li>
          <li>Evidence Passport, integrity checks, and Skill Quality Gate</li>
          <li>Apprentice practice with guided capture + adaptive progression</li>
          <li>Ask TOT clarifications on public Skill Card text</li>
          <li>My Library (local) and Community Library (Firestore discovery)</li>
          <li>Backend optional — private drafts and practice work offline</li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <Link to="/library" className="underline-offset-2 hover:underline">
            My Library
          </Link>
          <Link to="/community" className="underline-offset-2 hover:underline">
            Community
          </Link>
          <Link to="/apprentice" className="underline-offset-2 hover:underline">
            Apprentice Mode
          </Link>
        </div>
      </section>
    </div>
  );
}
