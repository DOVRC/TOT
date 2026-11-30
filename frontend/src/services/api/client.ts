import { apiErrorSchema } from '../../domain/schemas';
import { readPublicConfig } from '../firebase/config';
import { getFirebaseRuntime } from '../firebase/app';
import { getToken } from 'firebase/app-check';

export type BackendStatus = 'unknown' | 'online' | 'offline' | 'degraded';

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;
  readonly requestId?: string;

  constructor(code: string, message: string, status: number, requestId?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
    this.requestId = requestId;
  }
}

export interface ApiClientOptions {
  baseUrl?: string;
  timeoutMs?: number;
  getIdToken?: () => Promise<string | null>;
}

let backendStatus: BackendStatus = 'unknown';
const listeners = new Set<(status: BackendStatus) => void>();

export function getBackendStatus(): BackendStatus {
  return backendStatus;
}

export function subscribeBackendStatus(listener: (status: BackendStatus) => void): () => void {
  listeners.add(listener);
  listener(backendStatus);
  return () => listeners.delete(listener);
}

function setBackendStatus(status: BackendStatus): void {
  backendStatus = status;
  listeners.forEach((listener) => listener(status));
}

async function resolveAppCheckToken(signal?: AbortSignal): Promise<string | null> {
  const runtime = getFirebaseRuntime();
  if (runtime.status !== 'ready' || !runtime.appCheck) {
    return null;
  }
  try {
    const result = await Promise.race([
      getToken(runtime.appCheck, false),
      new Promise<null>((resolve) => {
        const onAbort = () => resolve(null);
        if (signal?.aborted) {
          resolve(null);
          return;
        }
        signal?.addEventListener('abort', onAbort, { once: true });
        setTimeout(() => resolve(null), 2_000);
      }),
    ]);
    if (!result || typeof result !== 'object' || !('token' in result)) {
      return null;
    }
    return result.token;
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  options: ApiClientOptions = {},
): Promise<T> {
  const config = readPublicConfig();
  const baseUrl = (options.baseUrl ?? config.apiBaseUrl).replace(/\/$/, '');
  if (!baseUrl) {
    setBackendStatus('offline');
    throw new ApiClientError(
      'BACKEND_NOT_CONFIGURED',
      'Optional Fastify backend is not configured for this build. Core TOT flows use Firebase and on-device storage.',
      0,
    );
  }
  const timeoutMs = options.timeoutMs ?? 8_000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    const idToken = options.getIdToken ? await options.getIdToken() : null;
    if (idToken) {
      headers.set('Authorization', `Bearer ${idToken}`);
    }

    const appCheckToken = await resolveAppCheckToken(controller.signal);
    if (appCheckToken) {
      headers.set('X-Firebase-AppCheck', appCheckToken);
    }

    if (controller.signal.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    });

    const text = await response.text();
    const payload = text ? (JSON.parse(text) as unknown) : null;

    if (!response.ok) {
      const parsed = apiErrorSchema.safeParse(payload);
      if (response.status >= 500) {
        setBackendStatus('degraded');
      }
      throw new ApiClientError(
        parsed.success ? parsed.data.error.code : 'HTTP_ERROR',
        parsed.success
          ? parsed.data.error.message
          : `Request failed with status ${response.status}`,
        response.status,
        parsed.success ? parsed.data.error.requestId : undefined,
      );
    }

    setBackendStatus('online');
    return payload as T;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }

    setBackendStatus('offline');
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiClientError('TIMEOUT', 'Backend request timed out.', 408);
    }

    throw new ApiClientError(
      'NETWORK_ERROR',
      error instanceof Error ? error.message : 'Backend is unreachable.',
      0,
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function checkBackendLive(): Promise<BackendStatus> {
  try {
    await apiRequest('/health/live', { method: 'GET' }, { timeoutMs: 3_000 });
    setBackendStatus('online');
    return 'online';
  } catch {
    setBackendStatus('offline');
    return 'offline';
  }
}
