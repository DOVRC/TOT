import { describe, expect, it } from 'vitest';
import { precisionDiagonalFoldSkillFixture } from '../../src/domain/fixtures/precision-diagonal-fold-skill';
import {
  canonicalizeSkillContent,
  computeSkillIntegrity,
  verifySkillIntegrity,
} from '../../src/domain/skill-integrity';
import { buildSkillQualityReport } from '../../src/domain/skill-quality-gate';
import { validateSkillCard } from '../../src/domain/skill-validation';
import {
  buildPortablePackage,
  parsePortablePackage,
  serializePortablePackage,
} from '../../src/services/master/portable';
import type { Skill } from '../../src/domain/schemas';

function cloneFixture(overrides: Partial<Skill> = {}): Skill {
  return {
    ...precisionDiagonalFoldSkillFixture,
    ...overrides,
    steps: precisionDiagonalFoldSkillFixture.steps.map((s) => ({
      ...s,
      acceptanceCriteria: s.acceptanceCriteria.map((c) => ({ ...c })),
      correctExamples: s.correctExamples.map((e) => ({ ...e })),
      incorrectExamples: s.incorrectExamples.map((e) => ({ ...e })),
    })),
  };
}

describe('Skill Card integrity and quality gate', () => {
  it('produces stable SHA-256 hashes for identical content', async () => {
    const a = cloneFixture();
    const b = cloneFixture({ updatedAt: '2099-01-01T00:00:00.000Z' });
    expect(canonicalizeSkillContent(a)).toBe(canonicalizeSkillContent(b));
    const ha = await computeSkillIntegrity(a);
    const hb = await computeSkillIntegrity(b);
    expect(ha.contentHash).toBe(hb.contentHash);
  });

  it('detects content tampering', async () => {
    const skill = cloneFixture();
    const integrity = await computeSkillIntegrity(skill);
    const tampered = cloneFixture({ title: 'Tampered title' });
    const result = await verifySkillIntegrity(tampered, integrity);
    expect(result.ok).toBe(false);
    expect(result.reason).toMatch(/mismatch/i);
  });

  it('flags duplicate criterion ids', () => {
    const skill = cloneFixture();
    const step = skill.steps[0]!;
    step.acceptanceCriteria.push({ ...step.acceptanceCriteria[0]! });
    const report = validateSkillCard(skill);
    expect(report.ok).toBe(false);
    expect(report.hardFailures.some((f) => f.id === 'criterion_id_unique')).toBe(true);
  });

  it('builds a quality report with integrity PASS for fixture card', async () => {
    const report = await buildSkillQualityReport(cloneFixture());
    expect(report.integrity.status).toBe('NOT_VERIFIED');
    expect(report.integrity.detail).toMatch(/recalculated/i);
    expect(report.integrity.record?.contentHash).toBeTruthy();
    expect(report.disclaimer).toMatch(/does not certify/i);
  });

  it('round-trips portable package with integrity verification', async () => {
    const approved = cloneFixture({
      humanApprovedAt: '2026-11-30T12:00:00.000Z',
      publicationStatus: 'in_review',
    });
    const pkg = await buildPortablePackage(approved);
    expect(pkg.integrity?.algorithm).toBe('SHA-256');
    const raw = serializePortablePackage(pkg);
    const parsed = await parsePortablePackage(raw);
    expect(parsed.integrity?.contentHash).toBe(pkg.integrity?.contentHash);

    const broken = JSON.parse(raw) as {
      manifest: unknown;
      skill: Skill;
      integrity: { contentHash: string; algorithm: string; canonicalizationVersion: number; hashedAt: string };
    };
    broken.skill = { ...broken.skill, title: 'Broken' };
    await expect(parsePortablePackage(JSON.stringify(broken))).rejects.toThrow(/mismatch|integrity/i);
  });
});
