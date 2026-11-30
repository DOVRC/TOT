import type { Skill } from './schemas';
import {
  computeSkillIntegrity,
  verifySkillIntegrity,
  type SkillIntegrity,
} from './skill-integrity';
import {
  assertPublicationEligible,
  validateSkillCard,
  type SkillCheckResult,
  type SkillCheckSeverity,
  type SkillValidationReport,
} from './skill-validation';

export type SkillQualityReport = {
  skillId: string;
  contentVersion: number;
  overall: SkillCheckSeverity;
  generatedAt: string;
  validation: SkillValidationReport;
  integrity: {
    status: SkillCheckSeverity;
    record?: SkillIntegrity;
    detail: string;
  };
  publication: {
    status: SkillCheckSeverity;
    detail: string;
    hardBlock: boolean;
  };
  checks: SkillCheckResult[];
  /** True only when no FAIL checks; WARNING/NOT_VERIFIED allowed. */
  mayPublish: boolean;
  disclaimer: string;
};

function worstSeverity(statuses: SkillCheckSeverity[]): SkillCheckSeverity {
  if (statuses.includes('FAIL')) return 'FAIL';
  if (statuses.includes('WARNING')) return 'WARNING';
  if (statuses.includes('NOT_VERIFIED')) return 'NOT_VERIFIED';
  return 'PASS';
}

/**
 * Structured Skill Quality Report for Master Studio / Library / publication.
 * Deterministic checks ≠ semantic certification of real-world correctness.
 */
export async function buildSkillQualityReport(
  skill: Skill,
  options?: {
    existingIntegrity?: SkillIntegrity;
    forPublication?: boolean;
  },
): Promise<SkillQualityReport> {
  const generatedAt = new Date().toISOString();
  const validation = options?.forPublication
    ? assertPublicationEligible(skill)
    : validateSkillCard(skill);

  let integrityStatus: SkillCheckSeverity = 'NOT_VERIFIED';
  let integrityDetail = 'Integrity hash not computed yet.';
  let record: SkillIntegrity | undefined;

  if (options?.existingIntegrity) {
    const verified = await verifySkillIntegrity(skill, options.existingIntegrity);
    if (verified.ok) {
      integrityStatus = 'PASS';
      integrityDetail = `SHA-256 content hash verified (${verified.actualHash.slice(0, 12)}…). Not a digital signature.`;
      record = options.existingIntegrity;
    } else {
      integrityStatus = 'FAIL';
      integrityDetail = verified.reason ?? 'Integrity verification failed.';
      record = options.existingIntegrity;
    }
  } else {
    record = await computeSkillIntegrity(skill, { hashedAt: generatedAt });
    // Recalculated digest only — no recorded artifact to compare against.
    integrityStatus = 'NOT_VERIFIED';
    integrityDetail = `SHA-256 digest recalculated from current content (${record.contentHash.slice(0, 12)}…). Not proof of remote/original match; not a digital signature.`;
  }

  const integrityCheck: SkillCheckResult = {
    id: 'integrity',
    label: 'Content integrity',
    severity: integrityStatus,
    kind: 'deterministic',
    detail: integrityDetail,
  };

  let publicationStatus: SkillCheckSeverity = 'NOT_VERIFIED';
  let publicationDetail = 'Publication eligibility not evaluated.';
  let hardBlock = false;

  if (options?.forPublication) {
    hardBlock = !validation.ok || integrityStatus === 'FAIL';
    publicationStatus = hardBlock ? 'FAIL' : validation.warnings.length ? 'WARNING' : 'PASS';
    publicationDetail = hardBlock
      ? `Publication blocked: ${validation.hardFailures.map((f) => f.id).join(', ') || integrityCheck.id}`
      : 'No hard structural failures for publication. Author consent still required at publish time.';
  }

  const publicationCheck: SkillCheckResult = {
    id: 'publication_gate',
    label: 'Publication gate',
    severity: publicationStatus,
    kind: 'deterministic',
    detail: publicationDetail,
  };

  const checks = [...validation.checks, integrityCheck, publicationCheck];
  const overall = worstSeverity(checks.map((c) => c.severity));
  const mayPublish =
    options?.forPublication === true
      ? !hardBlock
      : validation.ok && integrityStatus !== 'FAIL';

  return {
    skillId: skill.id,
    contentVersion: skill.contentVersion,
    overall,
    generatedAt,
    validation,
    integrity: {
      status: integrityStatus,
      record,
      detail: integrityDetail,
    },
    publication: {
      status: publicationStatus,
      detail: publicationDetail,
      hardBlock,
    },
    checks,
    mayPublish,
    disclaimer:
      'Structural PASS does not certify real-world technique correctness, expert accreditation, or cryptographic authorship.',
  };
}
