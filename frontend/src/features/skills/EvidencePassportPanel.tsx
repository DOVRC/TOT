import { useEffect, useState } from 'react';
import type { Skill } from '../../domain/schemas';
import {
  buildEvidencePassport,
  serializeEvidencePassportForExport,
  type EvidencePassport,
  type PassportFieldStatus,
} from '../../domain/skill-evidence-passport';
import type { SkillIntegrity } from '../../domain/skill-integrity';

function statusTone(status: PassportFieldStatus): string {
  switch (status) {
    case 'verified':
      return 'text-emerald-800';
    case 'failed':
      return 'text-red-800';
    case 'missing':
      return 'text-amber-900';
    case 'present':
      return 'text-[var(--obsidian)]';
    default:
      return 'muted';
  }
}

function FieldRow(props: {
  title: string;
  status: PassportFieldStatus;
  label: string;
  detail: string;
  extra?: string;
}) {
  return (
    <div className="border-t border-[color-mix(in_srgb,var(--obsidian)_12%,transparent)] py-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-[0.12em] muted">{props.title}</p>
        <p className={`text-xs font-medium ${statusTone(props.status)}`}>
          {props.status.replace('_', ' ')}
        </p>
      </div>
      <p className="mt-1 text-sm font-medium">{props.label}</p>
      <p className="mt-0.5 text-xs muted leading-relaxed">{props.detail}</p>
      {props.extra ? <p className="mt-1 font-mono text-[11px] muted">{props.extra}</p> : null}
    </div>
  );
}

export function EvidencePassportPanel(props: {
  skill: Skill;
  integrity?: SkillIntegrity;
  publicSurface?: boolean;
  compact?: boolean;
}) {
  const [passport, setPassport] = useState<EvidencePassport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(!props.compact);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    void buildEvidencePassport(props.skill, {
      integrity: props.integrity,
      publicSurface: props.publicSurface,
    })
      .then((p) => {
        if (!cancelled) setPassport(p);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Passport failed');
      });
    return () => {
      cancelled = true;
    };
  }, [props.skill, props.integrity, props.publicSurface]);

  return (
    <section className="rounded-2xl bg-[var(--surface)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[var(--gold)]">Evidence Passport</p>
          <h3 className="font-display text-xl">Knowledge history</h3>
        </div>
        <button
          type="button"
          className="rounded-lg bg-[var(--ivory)] px-3 py-1.5 text-xs"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? 'Hide' : 'Show'}
        </button>
      </div>
      <p className="mt-1 text-xs muted">
        Structural provenance for judges and learners — not a certificate.
      </p>

      {error ? <p className="mt-3 text-sm text-red-800">{error}</p> : null}
      {!passport && !error ? <p className="mt-3 text-xs muted">Building passport…</p> : null}

      {open && passport ? (
        <div className="mt-3">
          <FieldRow
            title="Content version"
            status="present"
            label={`v${passport.contentVersion} · schema ${passport.schemaVersion}`}
            detail={`Skill id ${passport.skillId}`}
          />
          <FieldRow
            title="Generation origin"
            status={passport.generationOrigin.status}
            label={passport.generationOrigin.label}
            detail={passport.generationOrigin.detail}
          />
          <FieldRow
            title="Review status"
            status={passport.reviewStatus.status}
            label={passport.reviewStatus.label}
            detail={passport.reviewStatus.detail}
          />
          <FieldRow
            title="Expert validation"
            status={passport.expertValidation.status}
            label={passport.expertValidation.label}
            detail={passport.expertValidation.detail}
          />
          <FieldRow
            title="Content integrity"
            status={passport.contentIntegrity.status}
            label={passport.contentIntegrity.label}
            detail={passport.contentIntegrity.detail}
            extra={passport.contentIntegrity.contentHashPreview}
          />
          <FieldRow
            title="Approved evidence references"
            status={passport.approvedEvidenceRefs.status}
            label={passport.approvedEvidenceRefs.label}
            detail={passport.approvedEvidenceRefs.detail}
          />
          <FieldRow
            title="AI inference provenance"
            status={passport.inferenceProvenance.status}
            label={passport.inferenceProvenance.label}
            detail={passport.inferenceProvenance.detail}
          />
          <FieldRow
            title="Publication state"
            status={passport.publicationState.status}
            label={passport.publicationState.label}
            detail={passport.publicationState.detail}
          />
          <FieldRow
            title="Privacy classification"
            status={passport.privacyClassification.status}
            label={passport.privacyClassification.label}
            detail={passport.privacyClassification.detail}
          />
          <FieldRow
            title="Version lineage"
            status={passport.versionLineage.status}
            label={passport.versionLineage.label}
            detail={passport.versionLineage.detail}
            extra={passport.versionLineage.parentContentHashPreview}
          />
          <FieldRow
            title="Validation status"
            status={passport.validationStatus.status}
            label={passport.validationStatus.label}
            detail={passport.validationStatus.detail}
          />

          <div className="mt-3 rounded-xl bg-[color-mix(in_srgb,white_55%,transparent)] p-3">
            <p className="text-xs font-medium uppercase tracking-[0.12em] muted">
              Skill Quality Gate
            </p>
            <p className="mt-1 text-sm font-medium">Overall: {passport.qualityReport.overall}</p>
            <ul className="mt-2 space-y-1 text-xs muted">
              {passport.qualityReport.checks
                .filter((c) => c.severity === 'FAIL' || c.severity === 'WARNING' || c.id === 'integrity')
                .slice(0, 8)
                .map((c) => (
                  <li key={c.id}>
                    [{c.severity}] {c.label}: {c.detail}
                  </li>
                ))}
            </ul>
            <p className="mt-2 text-[11px] muted leading-relaxed">{passport.disclaimer}</p>
          </div>

          <button
            type="button"
            className="mt-3 rounded-xl bg-[var(--obsidian)] px-3 py-2 text-xs text-[var(--ivory)]"
            onClick={() => {
              const blob = new Blob([serializeEvidencePassportForExport(passport)], {
                type: 'application/json',
              });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `${passport.skillId}.tot-passport.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            Export passport JSON
          </button>
        </div>
      ) : null}
    </section>
  );
}
