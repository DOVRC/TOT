import type { AdaptiveProgressReport, CaptureInstruction, ImageQualityReport } from '../../domain/adaptive-learning';

const STATE_LABEL: Record<string, string> = {
  NOT_ASSESSED: 'Not assessed',
  INSUFFICIENT_EVIDENCE: 'Insufficient evidence',
  DEVELOPING: 'Developing',
  CONSISTENT: 'Consistent',
  REVIEW_NEEDED: 'Review needed',
};

type Props = {
  report: AdaptiveProgressReport | null;
  captureInstructions: CaptureInstruction[];
  imageQuality: ImageQualityReport | null;
};

export function AdaptiveProgressPanel({ report, captureInstructions, imageQuality }: Props) {
  if (!report && captureInstructions.length === 0 && !imageQuality) return null;

  return (
    <section className="stack-sm" aria-label="Adaptive practice progression">
      {captureInstructions.length > 0 ? (
        <div className="stack-sm">
          <h3 className="font-display text-xl">Guided evidence capture</h3>
          <p className="muted text-sm">
            Capture instructions derived from acceptance criteria — not a guarantee of assessment
            success.
          </p>
          <ul className="stack-sm list-none p-0">
            {captureInstructions.map((row) => (
              <li key={row.criterionId} className="stack-xs">
                <strong>{row.description}</strong>
                {row.cameraAngle ? <span className="muted text-sm">Angle: {row.cameraAngle}</span> : null}
                {row.visibleLandmarks.length ? (
                  <span className="muted text-sm">
                    Visible landmarks: {row.visibleLandmarks.join(', ')}
                  </span>
                ) : null}
                {row.lighting ? <span className="muted text-sm">Lighting: {row.lighting}</span> : null}
                {row.framing ? <span className="muted text-sm">Framing: {row.framing}</span> : null}
                {row.occlusionAvoidance ? (
                  <span className="muted text-sm">{row.occlusionAvoidance}</span>
                ) : null}
                {!row.cameraAngle && !row.visibleLandmarks.length && row.rawGuidance ? (
                  <span className="muted text-sm">{row.rawGuidance}</span>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {imageQuality ? (
        <div className="stack-xs" role="status">
          <h3 className="font-display text-xl">Local image quality</h3>
          <p className="muted text-sm">{imageQuality.disclaimer}</p>
          <p className="text-sm">
            {imageQuality.width}×{imageQuality.height} ·{' '}
            {imageQuality.ok ? 'Ready for semantic assessment' : 'Fix quality issues first'}
          </p>
          {imageQuality.issues.length ? (
            <ul className="stack-xs">
              {imageQuality.issues.map((issue) => (
                <li key={issue.code} className="text-sm">
                  <strong>{issue.severity}:</strong> {issue.message}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted text-sm">No deterministic quality warnings.</p>
          )}
        </div>
      ) : null}

      {report ? (
        <div className="stack-sm">
          <h3 className="font-display text-xl">Skill progression</h3>
          <p className="muted text-sm">{report.overallSummary}</p>
          <ul className="stack-xs list-none p-0">
            {report.criteria.map((c) => (
              <li key={c.criterionId} className="text-sm">
                <strong>{c.description}</strong> — {STATE_LABEL[c.state] ?? c.state}
                {c.mandatory ? ' · mandatory' : ''}
              </li>
            ))}
          </ul>
          {report.recommendedFocus[0] ? (
            <div className="stack-xs">
              <strong>Recommended next practice</strong>
              <p className="text-sm">
                {report.recommendedFocus[0].description}: {report.recommendedFocus[0].reason}
              </p>
              {report.recommendedFocus[0].captureGuidance ? (
                <p className="muted text-sm">{report.recommendedFocus[0].captureGuidance}</p>
              ) : null}
              {report.recommendedFocus[0].correctiveHints[0] ? (
                <p className="muted text-sm">
                  Hint: {report.recommendedFocus[0].correctiveHints[0]}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="muted text-sm">All tracked criteria are consistent on this step.</p>
          )}
          <p className="muted text-xs">{report.disclaimer}</p>
          <p className="muted text-xs">Private learning history · Stored on this device only.</p>
        </div>
      ) : null}
    </section>
  );
}
