import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiRequest, ApiClientError } from '../../src/services/api/client';

vi.mock('../../src/services/firebase/app', () => ({
  getFirebaseRuntime: () => ({ status: 'not_configured', config: {} }),
}));

describe('API client', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('maps network failures to typed offline errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }),
    );

    await expect(apiRequest('/health/live')).rejects.toBeInstanceOf(ApiClientError);
    await expect(apiRequest('/health/live')).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('times out bounded requests', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, init?: RequestInit) => {
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        });
      }),
    );

    await expect(apiRequest('/health/live', {}, { timeoutMs: 20 })).rejects.toMatchObject({
      code: 'TIMEOUT',
    });
  }, 10_000);
});
