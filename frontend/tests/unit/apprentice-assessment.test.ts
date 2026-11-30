import { beforeEach, describe, expect, it, vi } from 'vitest';
import { precisionDiagonalFoldSkillFixture } from '../../src/domain/fixtures/precision-diagonal-fold-skill';
import { privateCriterionAssessmentModelSchema } from '../../src/domain/schemas';
import {
  runPrivateCriterionAssessment,
  storePracticePhotograph,
} from '../../src/services/apprentice';
import * as persistence from '../../src/services/persistence/db';
import { clearLocalProductData, getPrivateBlob } from '../../src/services/persistence/db';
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
    resizeImageForInference: vi.fn(async (file: File) => ({
      blob: new Blob([new Uint8Array([1, 2, 3])], { type: file.type || 'image/png' }),
      mimeType: file.type as 'image/jpeg' | 'image/png',
      dataUrl: 'data:image/png;base64,aaa',
      byteLength: 3,
    })),
  };
});

const mockedInference = vi.mocked(runFirebaseInference);

function pngFile(): File {
  return new File([new Uint8Array([1, 2, 3])], 'practice.png', { type: 'image/png' });
}

describe('Apprentice private criterion assessment', () => {
  beforeEach(async () => {
    await clearLocalProductData();
    mockedInference.mockReset();
  });

  it('parses strict assessment statuses and rejects unknown status values', () => {
    const ok = privateCriterionAssessmentModelSchema.parse({
      criteria: [
        {
          criterionId: 'pdf-ac-corners',
          status: 'SATISFIED',
          observation: 'Corners appear stacked.',
          evidenceAvailability: 'CLEAR',
          featureVisible: true,
          evidenceSufficient: true,
          supportingObservation: 'Both corner tips coincide at one point.',
          evaluable: true,
        },
      ],
      detectedMistakes: [],
      suggestedCorrections: [],
      insufficientEvidence: false,
    });
    expect(ok.criteria[0]?.status).toBe('SATISFIED');

    expect(() =>
      privateCriterionAssessmentModelSchema.parse({
        criteria: [
          {
            criterionId: 'pdf-ac-corners',
            status: 'pass',
            observation: 'bad status',
            evidenceAvailability: 'CLEAR',
            featureVisible: true,
            evidenceSufficient: true,
            supportingObservation: 'x',
            evaluable: true,
          },
        ],
        insufficientEvidence: false,
      }),
    ).toThrow();
  });

  it('stores practice photos as neverSync private blobs', async () => {
    const stored = await storePracticePhotograph(pngFile());
    const blob = await getPrivateBlob(stored.localPhotoKey);
    expect(blob?.kind).toBe('practice_photo');
    expect(blob?.neverSync).toBe(true);
  });

  it('routes assessment as ONLY_ON_DEVICE and aborts on IN_CLOUD', async () => {
    const stored = await storePracticePhotograph(pngFile());
    vi.spyOn(persistence, 'getPrivateBlob').mockResolvedValueOnce({
      id: stored.localPhotoKey,
      kind: 'practice_photo',
      mimeType: 'image/png',
      blob: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }),
      createdAt: new Date().toISOString(),
      neverSync: true,
    });
    mockedInference.mockResolvedValueOnce({
      data: '{}',
      requestedMode: 'ONLY_ON_DEVICE',
      actualSource: 'IN_CLOUD',
      latencyMs: 1,
      classification: 'PRIVATE_LOCAL_ONLY',
      operation: 'apprentice.private_criterion_assessment',
    });

    await expect(
      runPrivateCriterionAssessment({
        skill: precisionDiagonalFoldSkillFixture,
        step: precisionDiagonalFoldSkillFixture.steps[0]!,
        localPhotoKey: stored.localPhotoKey,
        mimeType: stored.mimeType,
        byteLength: stored.byteLength,
      }),
    ).rejects.toBeInstanceOf(InferencePolicyError);
  });

  it('persists feedback with privateDataLeftDevice false and ON_DEVICE source', async () => {
    const stored = await storePracticePhotograph(pngFile());
    const step = precisionDiagonalFoldSkillFixture.steps[0]!;
    vi.spyOn(persistence, 'getPrivateBlob').mockResolvedValueOnce({
      id: stored.localPhotoKey,
      kind: 'practice_photo',
      mimeType: 'image/png',
      blob: new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }),
      createdAt: new Date().toISOString(),
      neverSync: true,
    });
    mockedInference.mockResolvedValueOnce({
      data: JSON.stringify({
        criteria: step.acceptanceCriteria.map((c) => ({
          criterionId: c.id,
          status: 'INSUFFICIENT_EVIDENCE',
          observation: 'Photo too ambiguous for this criterion.',
          evidenceAvailability: 'OBSCURED',
          featureVisible: false,
          evidenceSufficient: false,
          supportingObservation: 'Feature region is blurred beyond recognition.',
          evaluable: false,
        })),
        detectedMistakes: [],
        suggestedCorrections: ['Retake with a clearer overhead angle'],
        insufficientEvidence: true,
      }),
      requestedMode: 'ONLY_ON_DEVICE',
      actualSource: 'ON_DEVICE',
      latencyMs: 42,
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

    expect(feedback.operation).toBe('apprentice.private_criterion_assessment');
    expect(feedback.inferenceSource).toBe('ON_DEVICE');
    expect(feedback.privateDataLeftDevice).toBe(false);
    expect(feedback.overallStatus).toBe('abstain');
    expect(feedback.criterionObservations.every((c) => c.status === 'INSUFFICIENT_EVIDENCE')).toBe(
      true,
    );
  });
});
