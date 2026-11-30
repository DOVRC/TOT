import { describe, expect, it, vi } from 'vitest';
import { executeInference } from '../../src/services/inference/engine';
import { InferencePolicyError } from '../../src/services/inference/types';

vi.mock('../../src/services/inference/firebase-adapter', () => ({
  runFirebaseInference: vi.fn(),
}));

describe('visual inference validation', () => {
  it('rejects non-private visual classification', async () => {
    await expect(
      executeInference({
        kind: 'visual',
        operation: 'test.visual',
        classification: 'PUBLIC',
        prompt: 'observe',
        image: {
          mimeType: 'image/jpeg',
          dataUrl: 'data:image/jpeg;base64,aaa',
          byteLength: 12,
        },
      }),
    ).rejects.toBeInstanceOf(InferencePolicyError);
  });

  it('rejects oversized private images before any network call', async () => {
    await expect(
      executeInference({
        kind: 'visual',
        operation: 'test.visual',
        classification: 'PRIVATE_LOCAL_ONLY',
        prompt: 'observe',
        image: {
          mimeType: 'image/png',
          dataUrl: 'data:image/png;base64,aaa',
          byteLength: 6 * 1024 * 1024,
        },
      }),
    ).rejects.toMatchObject({ code: 'IMAGE_SIZE_INVALID' });
  });
});
