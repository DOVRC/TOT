import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createEmptyDraft,
  runContrastiveVisualAnalysis,
  upsertExample,
  upsertStep,
} from '../../src/services/master';
import { clearLocalProductData } from '../../src/services/persistence/db';
import { runFirebaseInference } from '../../src/services/inference/firebase-adapter';
import { InferencePolicyError } from '../../src/services/inference/types';

vi.mock('../../src/services/inference/firebase-adapter', () => ({
  runFirebaseInference: vi.fn(),
}));

vi.mock('../../src/services/master/images', async () => {
  const actual = await vi.importActual<typeof import('../../src/services/master/images')>(
    '../../src/services/master/images',
  );
  return {
    ...actual,
    loadExpertPhotoDataUrl: vi.fn(async () => ({
      dataUrl: 'data:image/jpeg;base64,abc',
      mimeType: 'image/jpeg' as const,
      byteLength: 3,
    })),
  };
});

const mockedInference = vi.mocked(runFirebaseInference);

describe('Contrastive inference routing', () => {
  beforeEach(async () => {
    await clearLocalProductData();
    mockedInference.mockReset();
  });

  it('requires a correct/incorrect pair before analysis', async () => {
    let draft = createEmptyDraft();
    draft = upsertStep(draft, {
      ...draft.steps[0]!,
      title: 'A',
      instructions: 'A',
    });
    await expect(runContrastiveVisualAnalysis(draft, draft.steps[0]!.id)).rejects.toMatchObject({
      code: 'INSUFFICIENT_EXAMPLES',
    });
  });

  it('routes private visual analysis as ONLY_ON_DEVICE and aborts on IN_CLOUD source', async () => {
    let draft = createEmptyDraft();
    const stepId = draft.steps[0]!.id;
    draft = upsertStep(draft, { ...draft.steps[0]!, title: 'A', instructions: 'A' });
    draft = upsertExample(draft, {
      id: 'c1',
      stepId,
      label: 'correct',
      localAssetKey: 'blob_c',
      mimeType: 'image/jpeg',
      byteLength: 10,
      createdAt: new Date().toISOString(),
    });
    draft = upsertExample(draft, {
      id: 'i1',
      stepId,
      label: 'incorrect',
      localAssetKey: 'blob_i',
      mimeType: 'image/jpeg',
      byteLength: 10,
      createdAt: new Date().toISOString(),
    });

    mockedInference.mockResolvedValueOnce({
      data: '{}',
      requestedMode: 'ONLY_ON_DEVICE',
      actualSource: 'IN_CLOUD',
      latencyMs: 1,
      classification: 'PRIVATE_LOCAL_ONLY',
      operation: 'master.private_example_analysis',
    });

    await expect(runContrastiveVisualAnalysis(draft, stepId)).rejects.toBeInstanceOf(
      InferencePolicyError,
    );
    expect(mockedInference).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'visual',
        classification: 'PRIVATE_LOCAL_ONLY',
        requestedMode: 'ONLY_ON_DEVICE',
      }),
      'ONLY_ON_DEVICE',
      expect.anything(),
    );
  });
});
