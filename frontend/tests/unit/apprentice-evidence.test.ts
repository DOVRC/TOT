import { describe, expect, it } from 'vitest';
import { precisionDiagonalFoldSkillFixture } from '../../src/domain/fixtures/precision-diagonal-fold-skill';
import { applyEvidenceInvariants } from '../../src/services/apprentice/evidence';
import { acceptanceCriterionSchema } from '../../src/domain/schemas';

describe('Evidence-first invariants', () => {
  const criterion = precisionDiagonalFoldSkillFixture.steps[0]!.acceptanceCriteria[0]!;

  it('downgrades SATISFIED when evidence is OBSCURED', () => {
    const out = applyEvidenceInvariants(
      {
        criterionId: criterion.id,
        status: 'SATISFIED',
        observation: 'looks correct',
        evidenceAvailability: 'OBSCURED',
        featureVisible: false,
        evidenceSufficient: true,
        supportingObservation: 'looks correct',
        evaluable: true,
      },
      criterion,
    );
    expect(out.status).toBe('INSUFFICIENT_EVIDENCE');
    expect(out.invariantAdjusted).toBe(true);
    expect(out.evaluable).toBe(false);
  });

  it('blocks NOT_APPLICABLE bypass on mandatory criteria without evidence', () => {
    const out = applyEvidenceInvariants(
      {
        criterionId: criterion.id,
        status: 'NOT_APPLICABLE',
        observation: 'cannot see',
        evidenceAvailability: 'NOT_OBSERVABLE',
        featureVisible: false,
        evidenceSufficient: false,
        supportingObservation: 'Corners outside frame',
        evaluable: false,
      },
      criterion,
    );
    expect(out.status).toBe('INSUFFICIENT_EVIDENCE');
  });

  it('rejects PARTIAL evidence as a mandatory pass only when evidenceSufficient is false', () => {
    const out = applyEvidenceInvariants(
      {
        criterionId: criterion.id,
        status: 'SATISFIED',
        observation: 'Maybe aligned',
        evidenceAvailability: 'PARTIAL',
        featureVisible: true,
        evidenceSufficient: false,
        supportingObservation: 'One corner tip visible; the other is cropped',
        evaluable: true,
      },
      criterion,
    );
    expect(out.status).toBe('INSUFFICIENT_EVIDENCE');
  });

  it('keeps Skill Card criteria backward compatible when new fields omitted', () => {
    const parsed = acceptanceCriterionSchema.parse({
      id: 'legacy-ac',
      description: 'Legacy criterion',
      observableEvidence: 'Something visible',
      expertApproved: true,
    });
    expect(parsed.mandatory).toBeUndefined();
    expect(parsed.requiredVisibleFeatures).toBeUndefined();
  });

  it('does not force abstention solely because evidenceAvailability is PARTIAL', () => {
    const out = applyEvidenceInvariants(
      {
        criterionId: criterion.id,
        status: 'SATISFIED',
        observation: 'Corners meet at one point',
        evidenceAvailability: 'PARTIAL',
        featureVisible: true,
        evidenceSufficient: true,
        supportingObservation: 'Both corner tips coincide; lighting slightly uneven',
        evaluable: true,
      },
      criterion,
    );
    expect(out.status).toBe('SATISFIED');
  });

  it('preserves NOT_SATISFIED when failure evidence is CLEAR', () => {
    const out = applyEvidenceInvariants(
      {
        criterionId: criterion.id,
        status: 'NOT_SATISFIED',
        observation: 'Corner tips miss by a wide gap',
        evidenceAvailability: 'CLEAR',
        featureVisible: true,
        evidenceSufficient: true,
        supportingObservation: 'Upper corner tip sits several millimeters left of the lower tip',
        evaluable: true,
      },
      criterion,
    );
    expect(out.status).toBe('NOT_SATISFIED');
  });
});
