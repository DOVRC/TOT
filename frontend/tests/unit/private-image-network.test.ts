import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { executeStructuredVisualObservation } from '../../src/services/inference/engine';

const runFirebaseInference = vi.fn();

vi.mock('../../src/services/inference/firebase-adapter', () => ({
  runFirebaseInference: (...args: unknown[]) => runFirebaseInference(...args),
}));

describe('private visual inference network isolation', () => {
  const fetchSpy = vi.fn();

  beforeEach(() => {
    fetchSpy.mockReset();
    runFirebaseInference.mockReset();
    vi.stubGlobal('fetch', fetchSpy);
    runFirebaseInference.mockResolvedValue({
      data: JSON.stringify({
        observations: ['crease visible'],
        notableFeatures: [],
        insufficientEvidence: false,
      }),
      requestedMode: 'ONLY_ON_DEVICE',
      actualSource: 'ON_DEVICE',
      latencyMs: 12,
      classification: 'PRIVATE_LOCAL_ONLY',
      operation: 'test.visual',
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not call fetch while processing a private practice photograph', async () => {
    await executeStructuredVisualObservation({
      kind: 'visual',
      operation: 'test.visual',
      classification: 'PRIVATE_LOCAL_ONLY',
      requestedMode: 'ONLY_ON_DEVICE',
      prompt: 'observe',
      image: {
        mimeType: 'image/png',
        dataUrl: 'data:image/png;base64,aaa',
        byteLength: 32,
      },
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(runFirebaseInference).toHaveBeenCalledTimes(1);
    expect(runFirebaseInference.mock.calls[0]?.[1]).toBe('ONLY_ON_DEVICE');
  });
});
