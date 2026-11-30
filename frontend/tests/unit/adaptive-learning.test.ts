import { describe, expect, it } from 'vitest';
import {
  ADAPTIVE_THRESHOLDS,
  assessImageQualityDeterministic,
  buildAdaptiveProgressReport,
  buildCaptureInstructions,
  deriveCriterionProgress,
} from '../../src/domain/adaptive-learning';
import { precisionDiagonalFoldSkillFixture } from '../../src/domain/fixtures/precision-diagonal-fold-skill';
import type { PracticeFeedback } from '../../src/domain/schemas';

function feedback(
  attemptId: string,
  createdAt: string,
  statuses: Array<{ criterionId: string; status: PracticeFeedback['criterionObservations'][number]['status'] }>,
): PracticeFeedback {
  return {
    attemptId,
    skillId: precisionDiagonalFoldSkillFixture.id,
    stepId: precisionDiagonalFoldSkillFixture.steps[0]!.id,
    operation: 'apprentice.private_criterion_assessment',
    criterionObservations: statuses.map((s) => ({
      criterionId: s.criterionId,
      observation: 'test',
      status: s.status,
      met: s.status === 'SATISFIED' ? true : s.status === 'NOT_SATISFIED' ? false : null,
    })),
    detectedMistakes: [],
    suggestedCorrections: [],
    progressiveHintsShown: [],
    insufficientEvidence: statuses.some((s) => s.status === 'INSUFFICIENT_EVIDENCE'),
    overallStatus: 'needs_work',
    inferenceSource: 'ON_DEVICE',
    requestedMode: 'ONLY_ON_DEVICE',
    classification: 'PRIVATE_LOCAL_ONLY',
    privateDataLeftDevice: false,
    latencyMs: 1,
    createdAt,
  };
}

describe('adaptive-learning', () => {
  const step = precisionDiagonalFoldSkillFixture.steps[0]!;
  const criterion = step.acceptanceCriteria[0]!;

  it('marks never-assessed criteria as NOT_ASSESSED', () => {
    const progress = deriveCriterionProgress(criterion, []);
    expect(progress.state).toBe('NOT_ASSESSED');
  });

  it('does not treat a single success as CONSISTENT', () => {
    const history = [
      {
        attempt: {
          id: 'a1',
          skillId: 's',
          stepId: step.id,
          createdAt: '2026-01-02T00:00:00.000Z',
        },
        feedback: feedback('a1', '2026-01-02T00:00:00.000Z', [
          { criterionId: criterion.id, status: 'SATISFIED' },
        ]),
      },
    ];
    const progress = deriveCriterionProgress(criterion, history);
    expect(progress.state).not.toBe('CONSISTENT');
    expect(progress.satisfiedCount).toBe(1);
    expect(ADAPTIVE_THRESHOLDS.consistentMinSatisfied).toBeGreaterThan(1);
  });

  it('requires repeated satisfied evidence for CONSISTENT', () => {
    const history = [
      {
        attempt: { id: 'a2', skillId: 's', stepId: step.id, createdAt: '2026-01-03T00:00:00.000Z' },
        feedback: feedback('a2', '2026-01-03T00:00:00.000Z', [
          { criterionId: criterion.id, status: 'SATISFIED' },
        ]),
      },
      {
        attempt: { id: 'a1', skillId: 's', stepId: step.id, createdAt: '2026-01-02T00:00:00.000Z' },
        feedback: feedback('a1', '2026-01-02T00:00:00.000Z', [
          { criterionId: criterion.id, status: 'SATISFIED' },
        ]),
      },
    ];
    expect(deriveCriterionProgress(criterion, history).state).toBe('CONSISTENT');
  });

  it('flags consecutive failures as REVIEW_NEEDED', () => {
    const history = [
      {
        attempt: { id: 'a2', skillId: 's', stepId: step.id, createdAt: '2026-01-03T00:00:00.000Z' },
        feedback: feedback('a2', '2026-01-03T00:00:00.000Z', [
          { criterionId: criterion.id, status: 'NOT_SATISFIED' },
        ]),
      },
      {
        attempt: { id: 'a1', skillId: 's', stepId: step.id, createdAt: '2026-01-02T00:00:00.000Z' },
        feedback: feedback('a1', '2026-01-02T00:00:00.000Z', [
          { criterionId: criterion.id, status: 'NOT_SATISFIED' },
        ]),
      },
    ];
    expect(deriveCriterionProgress(criterion, history).state).toBe('REVIEW_NEEDED');
  });

  it('builds capture instructions from criteria without hardcoding origami', () => {
    const instructions = buildCaptureInstructions(step);
    expect(instructions.length).toBeGreaterThan(0);
    expect(instructions[0]?.cameraAngle || instructions[0]?.rawGuidance).toBeTruthy();
  });

  it('distinguishes image-quality FAIL from semantic evaluation', () => {
    const report = assessImageQualityDeterministic({ width: 100, height: 100, meanLuminance: 10 });
    expect(report.ok).toBe(false);
    expect(report.kind).toBe('image_quality');
    expect(report.issues.some((i) => i.code === 'resolution_low')).toBe(true);
  });

  it('recommends next practice from real history', () => {
    const report = buildAdaptiveProgressReport({
      skill: precisionDiagonalFoldSkillFixture,
      step,
      history: [],
    });
    expect(report.recommendedFocus[0]?.criterionId).toBeTruthy();
    expect(report.disclaimer.toLowerCase()).toContain('mastery');
  });
});
