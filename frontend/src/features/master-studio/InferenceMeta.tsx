import type { DataClassification, InferenceModeName, InferenceSource } from '../../domain/schemas';

export function InferenceMeta(props: {
  requestedMode?: InferenceModeName;
  actualSource?: InferenceSource;
  latencyMs?: number;
  classification?: DataClassification;
  privateDataLeftDevice?: boolean;
  humanAuthorizationRequired?: boolean;
  validationStatus?: string;
}) {
  if (!props.requestedMode && !props.actualSource) return null;
  return (
    <dl className="grid gap-2 rounded-xl bg-[var(--surface)] p-3 text-xs md:grid-cols-3">
      <div>
        <dt className="muted">Requested mode</dt>
        <dd className="font-medium">{props.requestedMode ?? '—'}</dd>
      </div>
      <div>
        <dt className="muted">Actual source</dt>
        <dd className="font-medium">{props.actualSource ?? '—'}</dd>
      </div>
      <div>
        <dt className="muted">Duration</dt>
        <dd className="font-medium">
          {typeof props.latencyMs === 'number' ? `${props.latencyMs} ms` : '—'}
        </dd>
      </div>
      <div>
        <dt className="muted">Private data left device</dt>
        <dd className="font-medium">{props.privateDataLeftDevice ? 'Yes' : 'No'}</dd>
      </div>
      <div>
        <dt className="muted">Human authorization</dt>
        <dd className="font-medium">
          {props.humanAuthorizationRequired ? 'Required' : 'Not required'}
        </dd>
      </div>
      <div>
        <dt className="muted">Validation</dt>
        <dd className="font-medium">{props.validationStatus ?? '—'}</dd>
      </div>
    </dl>
  );
}
