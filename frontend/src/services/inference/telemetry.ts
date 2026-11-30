import type { DataClassification, InferenceModeName, InferenceSource } from '../../domain/schemas';
import { totDb } from '../persistence/db';

export interface TelemetryInput {
  operation: string;
  classification: DataClassification;
  requestedMode: InferenceModeName;
  actualSource: InferenceSource;
  latencyMs: number;
  success: boolean;
  errorCode?: string;
}

export function recordInferenceTelemetry(input: TelemetryInput): void {
  const record = {
    id: crypto.randomUUID(),
    operation: input.operation,
    classification: input.classification,
    requestedMode: input.requestedMode,
    actualSource: input.actualSource,
    latencyMs: input.latencyMs,
    success: input.success,
    errorCode: input.errorCode,
    createdAt: new Date().toISOString(),
  };

  void totDb.inferenceRecords.put(record).catch(() => {
    // Telemetry must never break product flows.
  });
}
