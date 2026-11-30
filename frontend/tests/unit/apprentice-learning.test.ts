import { beforeEach, describe, expect, it, vi } from 'vitest';
import { precisionDiagonalFoldSkillFixture } from '../../src/domain/fixtures/precision-diagonal-fold-skill';
import type { PracticeFeedback } from '../../src/domain/schemas';
import {
  compareAttempts,
  isMandatoryCriterionComplete,
  listAttemptHistory,
  recordManualPracticeAssessment,
  selectProgressiveHints,
  storePracticePhotograph,
} from '../../src/services/apprentice';
import { clearLocalProductData } from '../../src/services/persistence/db';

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

function pngFile(): File {
  return new File([new Uint8Array([1, 2, 3])], 'practice.png', { type: 'image/png' });
}

function feedbackStub(
  attemptId: string,
  statuses: Array<'SATISFIED' | 'NOT_SATISFIED' | 'INSUFFICIENT_EVIDENCE'>,
): PracticeFeedback {
  const step = precisionDiagonalFoldSkillFixture.steps[0]!;
  return {
    attemptId,
    skillId: precisionDiagonalFoldSkillFixture.id,
    stepId: step.id,
    operation: 'apprentice.private_criterion_assessment',
    criterionObservations: step.acceptanceCriteria.map((c, i) => ({
      criterionId: c.id,
      observation: 'test',
      status: statuses[i] ?? 'INSUFFICIENT_EVIDENCE',
      met: statuses[i] === 'SATISFIED' ? true : statuses[i] === 'NOT_SATISFIED' ? false : null,
    })),
    detectedMistakes: [],
    suggestedCorrections: [],
    progressiveHintsShown: [],
    insufficientEvidence: statuses.includes('INSUFFICIENT_EVIDENCE'),
    overallStatus: statuses.every((s) => s === 'SATISFIED')
      ? 'pass'
      : statuses.includes('NOT_SATISFIED')
        ? 'needs_work'
        : 'abstain',
    inferenceSource: 'ON_DEVICE',
    requestedMode: 'ONLY_ON_DEVICE',
    classification: 'PRIVATE_LOCAL_ONLY',
    privateDataLeftDevice: false,
    latencyMs: 10,
    createdAt: new Date().toISOString(),
  };
}

describe('Apprentice corrective learning', () => {
  beforeEach(async () => {
    await clearLocalProductData();
  });

  it('never treats INSUFFICIENT_EVIDENCE as mandatory completion', () => {
    expect(isMandatoryCriterionComplete('INSUFFICIENT_EVIDENCE')).toBe(false);
    expect(isMandatoryCriterionComplete('SATISFIED')).toBe(true);
    expect(isMandatoryCriterionComplete('NOT_APPLICABLE')).toBe(true);
  });

  it('escalates progressive hints with prior failures', () => {
    const step = precisionDiagonalFoldSkillFixture.steps[0]!;
    expect(selectProgressiveHints(step, 0)).toEqual([]);
    expect(selectProgressiveHints(step, 1)).toHaveLength(1);
    expect(selectProgressiveHints(step, 2).length).toBeGreaterThanOrEqual(2);
  });

  it('compares attempts and tracks resolved criteria', () => {
    const prev = feedbackStub('a1', ['NOT_SATISFIED', 'NOT_SATISFIED', 'INSUFFICIENT_EVIDENCE']);
    const curr = feedbackStub('a2', ['SATISFIED', 'NOT_SATISFIED', 'SATISFIED']);
    const cmp = compareAttempts(prev, curr);
    expect(cmp.resolvedCriterionIds).toContain('pdf-ac-corners');
    expect(cmp.resolvedCriterionIds).toContain('pdf-ac-crease');
    expect(cmp.unresolvedCriterionIds).toContain('pdf-ac-triangle');
    expect(cmp.deltas.find((d) => d.criterionId === 'pdf-ac-corners')?.improved).toBe(true);
  });

  it('records manual practice without claiming ON_DEVICE success', async () => {
    const step = precisionDiagonalFoldSkillFixture.steps[0]!;
    const stored = await storePracticePhotograph(pngFile());
    const { feedback } = await recordManualPracticeAssessment({
      skill: precisionDiagonalFoldSkillFixture,
      step,
      localPhotoKey: stored.localPhotoKey,
      mimeType: stored.mimeType,
      byteLength: stored.byteLength,
      marks: step.acceptanceCriteria.map((c) => ({
        criterionId: c.id,
        status: 'NOT_SATISFIED' as const,
        observation: 'corners miss',
      })),
    });
    expect(feedback.inferenceSource).toBe('UNKNOWN');
    expect(feedback.privateDataLeftDevice).toBe(false);
    expect(feedback.overallStatus).toBe('needs_work');
    expect(feedback.progressiveHintsShown.length).toBeGreaterThan(0);

    const history = await listAttemptHistory(precisionDiagonalFoldSkillFixture.id, step.id);
    expect(history).toHaveLength(1);
    expect(history[0]?.feedback?.attemptId).toBe(feedback.attemptId);
  });
});
