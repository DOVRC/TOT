import { visualObservationSchema } from '../../domain/schemas';
import { resolveInferenceMode } from './policy';
import { runFirebaseInference, type InferenceExecutionOptions } from './firebase-adapter';
import {
  InferencePolicyError,
  InferenceRuntimeError,
  type InferenceRequest,
  type InferenceResult,
} from './types';
import { recordInferenceTelemetry } from './telemetry';

const MAX_PRIVATE_IMAGE_BYTES = 5 * 1024 * 1024;

function validateVisualRequest(request: InferenceRequest): void {
  if (request.kind !== 'visual') {
    return;
  }

  if (request.classification !== 'PRIVATE_LOCAL_ONLY') {
    throw new InferencePolicyError(
      'VISUAL_MUST_BE_PRIVATE',
      'Product visual practice photographs must be classified PRIVATE_LOCAL_ONLY.',
    );
  }

  if (request.image.mimeType !== 'image/jpeg' && request.image.mimeType !== 'image/png') {
    throw new InferencePolicyError(
      'UNSUPPORTED_IMAGE_TYPE',
      'Only JPEG and PNG photographs are supported for local visual inference.',
    );
  }

  if (request.image.byteLength <= 0 || request.image.byteLength > MAX_PRIVATE_IMAGE_BYTES) {
    throw new InferencePolicyError(
      'IMAGE_SIZE_INVALID',
      'Photograph must be between 1 byte and 5 MB.',
    );
  }
}

export async function executeInference(
  request: InferenceRequest,
  options: InferenceExecutionOptions = {},
): Promise<InferenceResult<string>> {
  validateVisualRequest(request);

  const mode = resolveInferenceMode(request.classification, request.requestedMode);

  try {
    const result = await runFirebaseInference(request, mode, options);
    recordInferenceTelemetry({
      operation: request.operation,
      classification: request.classification,
      requestedMode: mode,
      actualSource: result.actualSource,
      latencyMs: result.latencyMs,
      success: true,
    });
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown inference error';
    const code =
      error instanceof InferencePolicyError || error instanceof InferenceRuntimeError
        ? error.code
        : 'INFERENCE_FAILED';

    recordInferenceTelemetry({
      operation: request.operation,
      classification: request.classification,
      requestedMode: mode,
      actualSource: 'UNKNOWN',
      latencyMs: 0,
      success: false,
      errorCode: code,
    });

    if (error instanceof InferencePolicyError || error instanceof InferenceRuntimeError) {
      throw error;
    }

    throw new InferenceRuntimeError(code, message);
  }
}

export async function executeStructuredVisualObservation(
  request: InferenceRequest,
  options: InferenceExecutionOptions = {},
) {
  const result = await executeInference(request, options);
  let parsed: unknown;
  try {
    parsed = JSON.parse(result.data);
  } catch {
    throw new InferenceRuntimeError(
      'MALFORMED_STRUCTURED_OUTPUT',
      'Model returned non-JSON structured output.',
    );
  }

  const validated = visualObservationSchema.safeParse(parsed);
  if (!validated.success) {
    throw new InferenceRuntimeError('STRUCTURED_OUTPUT_VALIDATION_FAILED', validated.error.message);
  }

  return {
    ...result,
    data: validated.data,
  };
}
