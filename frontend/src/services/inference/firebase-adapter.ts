import {
  getGenerativeModel,
  InferenceMode,
  InferenceSource as FirebaseInferenceSource,
  Schema,
  type GenerativeModel,
} from 'firebase/ai';
import { getFirebaseRuntime } from '../firebase/app';
import { readPublicConfig } from '../firebase/config';
import type { InferenceModeName, InferenceSource } from '../../domain/schemas';
import {
  InferenceRuntimeError,
  type InferenceRequest,
  type InferenceResult,
  type StructuredOutputProfile,
} from './types';
import {
  ON_DEVICE_MULTIMODAL_CREATE_OPTIONS,
  ON_DEVICE_TEXT_CREATE_OPTIONS,
} from './on-device-options';

const MODE_MAP: Record<InferenceModeName, (typeof InferenceMode)[keyof typeof InferenceMode]> = {
  ONLY_ON_DEVICE: InferenceMode.ONLY_ON_DEVICE,
  PREFER_ON_DEVICE: InferenceMode.PREFER_ON_DEVICE,
  ONLY_IN_CLOUD: InferenceMode.ONLY_IN_CLOUD,
  PREFER_IN_CLOUD: InferenceMode.PREFER_IN_CLOUD,
};

export interface InferenceExecutionOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  onProgress?: (elapsedMs: number) => void;
}

function mapInferenceSource(value: unknown): InferenceSource {
  if (
    value === FirebaseInferenceSource.ON_DEVICE ||
    value === 'ON_DEVICE' ||
    value === 'on_device'
  ) {
    return 'ON_DEVICE';
  }
  if (value === FirebaseInferenceSource.IN_CLOUD || value === 'IN_CLOUD' || value === 'in_cloud') {
    return 'IN_CLOUD';
  }
  return 'UNKNOWN';
}

function masterVisualSchema() {
  return Schema.object({
    properties: {
      observations: Schema.array({ items: Schema.string() }),
      notableFeatures: Schema.array({ items: Schema.string() }),
      insufficientEvidence: Schema.boolean(),
      caution: Schema.string(),
    },
    optionalProperties: ['caution', 'notableFeatures'],
  });
}

function apprenticeCriterionSchema() {
  return Schema.object({
    properties: {
      criteria: Schema.array({
        items: Schema.object({
          properties: {
            criterionId: Schema.string(),
            status: Schema.enumString({
              enum: [
                'SATISFIED',
                'NOT_SATISFIED',
                'INSUFFICIENT_EVIDENCE',
                'NOT_APPLICABLE',
              ],
            }),
            observation: Schema.string(),
            evidenceAvailability: Schema.enumString({
              enum: ['CLEAR', 'PARTIAL', 'OBSCURED', 'NOT_OBSERVABLE'],
            }),
            featureVisible: Schema.boolean(),
            evidenceSufficient: Schema.boolean(),
            supportingObservation: Schema.string(),
            evaluable: Schema.boolean(),
          },
        }),
      }),
      detectedMistakes: Schema.array({ items: Schema.string() }),
      suggestedCorrections: Schema.array({ items: Schema.string() }),
      insufficientEvidence: Schema.boolean(),
      caution: Schema.string(),
    },
    optionalProperties: ['caution', 'detectedMistakes', 'suggestedCorrections'],
  });
}

function resolveStructuredProfile(
  request: InferenceRequest,
): StructuredOutputProfile {
  if (request.structuredOutput) return request.structuredOutput;
  return request.kind === 'visual' ? 'master_visual' : 'none';
}

function schemaForProfile(profile: StructuredOutputProfile) {
  if (profile === 'master_visual') return masterVisualSchema();
  if (profile === 'apprentice_criterion') return apprenticeCriterionSchema();
  return null;
}

function createModel(
  mode: InferenceModeName,
  profile: StructuredOutputProfile,
): GenerativeModel {
  const runtime = getFirebaseRuntime();
  if (runtime.status !== 'ready') {
    throw new InferenceRuntimeError(
      'FIREBASE_UNAVAILABLE',
      runtime.status === 'not_configured'
        ? 'Firebase is not configured. Populate frontend/.env.local with Firebase web credentials.'
        : `Firebase initialization error: ${runtime.message}`,
    );
  }

  const cloudModel = readPublicConfig().cloudModel || 'gemini-3.5-flash-lite';
  const jsonSchema = schemaForProfile(profile);
  const structured = jsonSchema !== null;
  const createOptions = structured
    ? ON_DEVICE_MULTIMODAL_CREATE_OPTIONS
    : ON_DEVICE_TEXT_CREATE_OPTIONS;

  return getGenerativeModel(runtime.ai, {
    mode: MODE_MAP[mode],
    inCloudParams: {
      model: cloudModel,
      ...(structured
        ? {
            generationConfig: {
              responseMimeType: 'application/json',
              responseSchema: jsonSchema,
            },
          }
        : {}),
    },
    onDeviceParams: {
      createOptions,
      ...(structured
        ? {
            promptOptions: {
              responseConstraint: jsonSchema,
            },
          }
        : {}),
    },
  });
}

function toInlineData(dataUrl: string, mimeType: string) {
  const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1]! : dataUrl;
  return {
    inlineData: {
      mimeType,
      data: base64,
    },
  };
}

async function withTimeoutAndProgress<T>(
  operation: Promise<T>,
  options: InferenceExecutionOptions,
): Promise<T> {
  const timeoutMs = options.timeoutMs ?? 120_000;
  const started = performance.now();
  let progressTimer: ReturnType<typeof setInterval> | undefined;
  let timeoutTimer: ReturnType<typeof setTimeout> | undefined;

  const cleanup = () => {
    if (progressTimer) clearInterval(progressTimer);
    if (timeoutTimer) clearTimeout(timeoutTimer);
  };

  if (options.onProgress) {
    progressTimer = setInterval(() => {
      options.onProgress?.(Math.round(performance.now() - started));
    }, 250);
  }

  try {
    return await new Promise<T>((resolve, reject) => {
      if (options.signal?.aborted) {
        reject(new InferenceRuntimeError('CANCELLED', 'Inference cancelled by user.'));
        return;
      }

      const onAbort = () => {
        reject(new InferenceRuntimeError('CANCELLED', 'Inference cancelled by user.'));
      };
      options.signal?.addEventListener('abort', onAbort, { once: true });

      timeoutTimer = setTimeout(() => {
        reject(
          new InferenceRuntimeError(
            'TIMEOUT',
            `Inference exceeded ${timeoutMs} ms. The Firebase SDK may continue work in the background until the browser settles.`,
          ),
        );
      }, timeoutMs);

      operation.then(
        (value) => {
          options.signal?.removeEventListener('abort', onAbort);
          resolve(value);
        },
        (error: unknown) => {
          options.signal?.removeEventListener('abort', onAbort);
          reject(error);
        },
      );
    });
  } finally {
    cleanup();
  }
}

export async function prepareOnDeviceModel(
  mode: InferenceModeName = 'PREFER_ON_DEVICE',
  options: InferenceExecutionOptions = {},
): Promise<void> {
  const model = createModel(mode, 'none');
  if (typeof model.initializeDeviceModel === 'function') {
    await withTimeoutAndProgress(model.initializeDeviceModel(), {
      ...options,
      timeoutMs: options.timeoutMs ?? 180_000,
    });
  }
}

export async function runFirebaseInference(
  request: InferenceRequest,
  mode: InferenceModeName,
  options: InferenceExecutionOptions = {},
): Promise<InferenceResult<string>> {
  const started = performance.now();
  const profile = resolveStructuredProfile(request);
  const structured = profile !== 'none';
  const model = createModel(mode, profile);

  try {
    if (mode === 'ONLY_ON_DEVICE' || mode === 'PREFER_ON_DEVICE') {
      if (typeof model.initializeDeviceModel === 'function') {
        await withTimeoutAndProgress(model.initializeDeviceModel(), {
          ...options,
          timeoutMs: options.timeoutMs ?? 180_000,
        });
      }
    }

    const parts =
      request.kind === 'visual'
        ? [request.prompt, toInlineData(request.image.dataUrl, request.image.mimeType)]
        : request.prompt;

    const result = await withTimeoutAndProgress(model.generateContent(parts), {
      ...options,
      timeoutMs: options.timeoutMs ?? (structured ? 120_000 : 60_000),
    });
    const text = result.response.text();
    const actualSource = mapInferenceSource(
      (result.response as { inferenceSource?: unknown }).inferenceSource,
    );

    return {
      data: text,
      requestedMode: mode,
      actualSource,
      latencyMs: Math.round(performance.now() - started),
      classification: request.classification,
      operation: request.operation,
      rawText: text,
    };
  } catch (error) {
    if (error instanceof InferenceRuntimeError) {
      throw error;
    }
    const raw = error instanceof Error ? error.message : 'Firebase AI Logic inference failed';
    const lower = raw.toLowerCase();
    if (
      /\b403\b/.test(raw) ||
      lower.includes('app check') ||
      lower.includes('appcheck') ||
      lower.includes('fetch-status-error')
    ) {
      throw new InferenceRuntimeError(
        'APP_CHECK_DENIED',
        `App Check blocked cloud inference (sanitized): ${raw.replace(/debug token[:\s]+[^\s,]+/gi, 'debug token: [REDACTED]')}`,
      );
    }
    throw new InferenceRuntimeError('INFERENCE_FAILED', raw);
  }
}
