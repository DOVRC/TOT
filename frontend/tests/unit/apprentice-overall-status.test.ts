import { beforeEach, describe, expect, it, vi } from 'vitest';
import { precisionDiagonalFoldSkillFixture } from '../../src/domain/fixtures/precision-diagonal-fold-skill';
import {
  runPrivateCriterionAssessment,
  storePracticePhotograph,
} from '../../src/services/apprentice';
import * as persistence from '../../src/services/persistence/db';
import { clearLocalProductData } from '../../src/services/persistence/db';
import { runFirebaseInference } from '../../src/services/inference/firebase-adapter';

vi.mock('../../src/services/inference/firebase-adapter', () => ({
  runFirebaseInference: vi.fn(),
}));

vi.mock('../../src/services/master/images', async () => {
  const actual = await vi.importActual<typeof import('../../src/services/master/images')>(
    '../../src/services/master/images',
  );
  return {
    ...actual,
    resizeImageForInference: vi.fn(async (file: File) => ({
      blob: new Blob([new Uint8Array([1, 2, 3])], { type: file.type || 'image/png' }),
      mimeType: file.type as 'image/jpeg' | 'image/png',
      dataUrl: 'data:image/png;base64,aaa',
      byteLength: 3,
    })),
  };
});

const mockedInference = vi.mocked(runFirebaseInference);

describe('Apprentice overall status calibration', () => {
  beforeEach(async () => {
    await clearLocalProductData();
    mockedInference.mockReset();
  });

  it('returns needs_work when any criterion is NOT_SATISFIED even if another is insufficient', async () => {
    const step = precisionDiagonalFoldSkillFixture.steps[0]!;
    const stored = await storePracticePhotograph(
      new File([new Uint8Array([1, 2, 3])], 'p.png', { type: 'image/png' }),
    );
    vi.spyOn(persistence, 'getPrivateBlob').mockResolvedValueOnce({
      id: stored.localPhotoKey,
      kind: 'practice_photo',
      mimeType: 'image/png',
      blob: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }),
      createdAt: new Date().toISOString(),
      neverSync: true,
    });

    const [c0, c1, c2] = step.acceptanceCriteria;
    mockedInference.mockResolvedValueOnce({
      data: JSON.stringify({
        criteria: [
          {
            criterionId: c0!.id,
            status: 'NOT_SATISFIED',
            observation: 'Corners miss',
            evidenceAvailability: 'CLEAR',
            featureVisible: true,
            evidenceSufficient: true,
            supportingObservation: 'Tips offset by several millimeters',
            evaluable: true,
          },
          {
            criterionId: c1!.id,
            status: 'INSUFFICIENT_EVIDENCE',
            observation: 'Outline partially cropped',
            evidenceAvailability: 'PARTIAL',
            featureVisible: false,
            evidenceSufficient: false,
            supportingObservation: 'Right edge outside frame',
            evaluable: false,
          },
          {
            criterionId: c2!.id,
            status: 'SATISFIED',
            observation: 'Crease looks straight',
            evidenceAvailability: 'CLEAR',
            featureVisible: true,
            evidenceSufficient: true,
            supportingObservation: 'Crease runs corner to corner without bend',
            evaluable: true,
          },
        ],
        detectedMistakes: ['misaligned corners'],
        suggestedCorrections: ['align corners'],
        insufficientEvidence: false,
      }),
      requestedMode: 'ONLY_ON_DEVICE',
      actualSource: 'ON_DEVICE',
      latencyMs: 10,
      classification: 'PRIVATE_LOCAL_ONLY',
      operation: 'apprentice.private_criterion_assessment',
    });

    const { feedback } = await runPrivateCriterionAssessment({
      skill: precisionDiagonalFoldSkillFixture,
      step,
      localPhotoKey: stored.localPhotoKey,
      mimeType: stored.mimeType,
      byteLength: stored.byteLength,
    });

    expect(feedback.overallStatus).toBe('needs_work');
    expect(feedback.criterionObservations.some((c) => c.status === 'NOT_SATISFIED')).toBe(true);
  });
});
