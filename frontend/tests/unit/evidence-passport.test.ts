import { describe, expect, it } from 'vitest';
import { precisionDiagonalFoldSkillFixture } from '../../src/domain/fixtures/precision-diagonal-fold-skill';
import {
  buildEvidencePassport,
  serializeEvidencePassportForExport,
} from '../../src/domain/skill-evidence-passport';

describe('Evidence Passport', () => {
  it('builds a passport that distinguishes missing provenance from verification', async () => {
    const passport = await buildEvidencePassport(precisionDiagonalFoldSkillFixture, {
      publicSurface: true,
    });
    expect(passport.skillId).toBe(precisionDiagonalFoldSkillFixture.id);
    expect(passport.generationOrigin.label).toMatch(/fixture/i);
    expect(passport.contentIntegrity.status).toBe('present');
    expect(passport.contentIntegrity.label).toMatch(/recalculated/i);
    expect(passport.reviewStatus.status).not.toBe('verified');
    expect(passport.expertValidation.status).toBe('not_applicable');
    expect(passport.approvedEvidenceRefs.status).toBe('missing');
    expect(passport.inferenceProvenance.status).toBe('missing');
    expect(passport.disclaimer).toMatch(/not accreditation/i);
    expect(passport.qualityReport.overall).toBeTruthy();
  });

  it('exports portable JSON without embedding private observation text', async () => {
    const passport = await buildEvidencePassport(precisionDiagonalFoldSkillFixture);
    const raw = serializeEvidencePassportForExport(passport);
    expect(raw).toContain('tot-evidence-passport');
    expect(raw).not.toContain('localAssetKey');
    expect(raw.toLowerCase()).not.toContain('data:image');
  });
});
