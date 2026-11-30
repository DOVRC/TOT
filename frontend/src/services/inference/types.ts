import type { DataClassification, InferenceModeName, InferenceSource } from '../../domain/schemas';

export class InferencePolicyError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'InferencePolicyError';
    this.code = code;
  }
}

export class InferenceRuntimeError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'InferenceRuntimeError';
    this.code = code;
  }
}

/** Which JSON response constraint to apply for structured model output. */
export type StructuredOutputProfile = 'master_visual' | 'apprentice_criterion' | 'none';

export interface InferenceRequestBase {
  operation: string;
  classification: DataClassification;
  prompt: string;
  requestedMode?: InferenceModeName;
  /** Defaults: visual → master_visual; text → none. */
  structuredOutput?: StructuredOutputProfile;
}

export interface TextInferenceRequest extends InferenceRequestBase {
  kind: 'text';
}

export interface VisualInferenceRequest extends InferenceRequestBase {
  kind: 'visual';
  image: {
    mimeType: 'image/jpeg' | 'image/png';
    dataUrl: string;
    byteLength: number;
  };
}

export type InferenceRequest = TextInferenceRequest | VisualInferenceRequest;

export interface InferenceResult<T = string> {
  data: T;
  requestedMode: InferenceModeName;
  actualSource: InferenceSource;
  latencyMs: number;
  classification: DataClassification;
  operation: string;
  rawText?: string;
}

export type LocalModelAvailability =
  | 'available'
  | 'downloadable'
  | 'downloading'
  | 'unavailable'
  | 'unsupported_browser'
  | 'unknown'
  | 'initialization_failure';
