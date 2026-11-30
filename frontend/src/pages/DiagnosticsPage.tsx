import { DiagnosticsPanel } from '../features/diagnostics/DiagnosticsPanel';

export function DiagnosticsPage() {
  return (
    <div className="mx-auto max-w-5xl animate-fade-rise space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.22em] text-[var(--gold)]">AI Diagnostics</p>
        <h1 className="font-display mt-2 text-4xl">Hybrid feasibility vertical slice</h1>
        <p className="mt-3 muted max-w-3xl">
          These tests call Firebase AI Logic directly from the browser. Results are never
          fabricated. Missing credentials or unsupported hardware are labeled BLOCKED.
        </p>
      </header>
      <DiagnosticsPanel />
    </div>
  );
}
