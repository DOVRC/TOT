import type { Skill } from './schemas';
import type { SkillIntegrity } from './skill-integrity';
import { buildSkillQualityReport, type SkillQualityReport } from './skill-quality-gate';

export type PassportFieldStatus = 'present' | 'missing' | 'verified' | 'failed' | 'not_applicable';

export type EvidencePassport = {
  skillId: string;
  contentVersion: number;
  schemaVersion: number;
  generationOrigin: {
    status: PassportFieldStatus;
    label: string;
    detail: string;
  };
  reviewStatus: {
    status: PassportFieldStatus;
    label: string;
    detail: string;
  };
  expertValidation: {
    status: PassportFieldStatus;
    label: string;
    detail: string;
  };
  contentIntegrity: {
    status: PassportFieldStatus;
    label: string;
    detail: string;
    contentHashPreview?: string;
    algorithm?: string;
  };
  approvedEvidenceRefs: {
    status: PassportFieldStatus;
    label: string;
    detail: string;
    linkedCriteria: number;
    totalCriteria: number;
  };
  inferenceProvenance: {
    status: PassportFieldStatus;
    label: string;
    detail: string;
  };
  publicationState: {
    status: PassportFieldStatus;
    label: string;
    detail: string;
  };
  privacyClassification: {
    status: PassportFieldStatus;
    label: string;
    detail: string;
  };
  versionLineage: {
    status: PassportFieldStatus;
    label: string;
    detail: string;
    parentContentHashPreview?: string;
  };
  validationStatus: {
    status: PassportFieldStatus;
    label: string;
    detail: string;
    overall: string;
  };
  disclaimer: string;
  qualityReport: SkillQualityReport;
};

function countCriteria(skill: Skill): { total: number; linked: number } {
  let total = 0;
  let linked = 0;
  for (const step of skill.steps) {
    for (const c of step.acceptanceCriteria) {
      total += 1;
      if (c.sourceObservationIds?.length) linked += 1;
    }
  }
  return { total, linked };
}

/**
 * Compact Evidence Passport for public Skill Card surfaces.
 * Never includes private observations, photographs, or practice history.
 * Missing fields are labeled explicitly — absence ≠ verification success.
 */
export async function buildEvidencePassport(
  skill: Skill,
  options?: { integrity?: SkillIntegrity; publicSurface?: boolean },
): Promise<EvidencePassport> {
  const qualityReport = await buildSkillQualityReport(skill, {
    existingIntegrity: options?.integrity,
    forPublication: false,
  });
  const { total, linked } = countCriteria(skill);
  const isFixture =
    skill.id.startsWith('fixture-') ||
    skill.description.toUpperCase().includes('FIXTURE') ||
    skill.authorId === 'fixture-author';

  const generationOrigin = isFixture
    ? {
        status: 'present' as const,
        label: 'Engineering fixture / demo card',
        detail:
          'Labeled synthetic or handcrafted Skill Card for demonstration. Not independent expert fieldwork.',
      }
    : skill.originDraftId
      ? {
          status: 'present' as const,
          label: 'Master Studio draft lineage',
          detail: `Origin draft id recorded. Synthesis may include AI-suggested text that required author review.`,
        }
      : {
          status: 'missing' as const,
          label: 'Generation origin not recorded',
          detail: 'No originDraftId on this card. Compatible with older imports.',
        };

  const reviewStatus = skill.humanApprovedAt
    ? {
        status: 'present' as const,
        label: 'Author-reported approval',
        detail: `humanApprovedAt ${skill.humanApprovedAt}. Author-reported review only — not independently verified expert approval or accreditation.`,
      }
    : {
        status: 'missing' as const,
        label: 'Author approval timestamp missing',
        detail: 'No humanApprovedAt. Treat as unreviewed for publication purposes.',
      };

  const expertValidation = {
    status: 'not_applicable' as const,
    label: 'Independent expert validation not recorded',
    detail:
      'TOT does not claim domain-expert accreditation. Synthetic QA operator approval is never shown as independent expert validation.',
  };

  const integrityRecord = options?.integrity ?? qualityReport.integrity.record;
  const recordedDigestVerified =
    Boolean(options?.integrity) && qualityReport.integrity.status === 'PASS';
  const contentIntegrity =
    recordedDigestVerified && integrityRecord
      ? {
          status: 'verified' as const,
          label: 'Recorded integrity digest verified',
          detail: qualityReport.integrity.detail,
          contentHashPreview: `${integrityRecord.contentHash.slice(0, 16)}…`,
          algorithm: integrityRecord.algorithm,
        }
      : qualityReport.integrity.status === 'FAIL'
        ? {
            status: 'failed' as const,
            label: 'Integrity verification failed',
            detail: qualityReport.integrity.detail,
          }
        : integrityRecord
          ? {
              status: 'present' as const,
              label: 'Digest recalculated from current content',
              detail:
                'Local SHA-256 of the loaded Skill Card. Not proof that remotely downloaded content matches an original author artifact; not a digital signature.',
              contentHashPreview: `${integrityRecord.contentHash.slice(0, 16)}…`,
              algorithm: integrityRecord.algorithm,
            }
          : {
              status: 'missing' as const,
              label: 'Original integrity metadata missing',
              detail: qualityReport.integrity.detail,
            };

  const approvedEvidenceRefs =
    total === 0
      ? {
          status: 'failed' as const,
          label: 'No acceptance criteria',
          detail: 'Skill Card has no criteria to reference evidence.',
          linkedCriteria: 0,
          totalCriteria: 0,
        }
      : linked === total
        ? {
            status: 'verified' as const,
            label: 'All criteria reference observations',
            detail: `${linked}/${total} criteria include sourceObservationIds (ids only; private observation text not exposed).`,
            linkedCriteria: linked,
            totalCriteria: total,
          }
        : linked > 0
          ? {
              status: 'present' as const,
              label: 'Partial provenance coverage',
              detail: `${linked}/${total} criteria include sourceObservationIds.`,
              linkedCriteria: linked,
              totalCriteria: total,
            }
          : {
              status: 'missing' as const,
              label: 'No observation references',
              detail:
                'Criteria lack sourceObservationIds. Common on fixtures/legacy cards; not proof of missing evidence.',
              linkedCriteria: 0,
              totalCriteria: total,
            };

  const inferenceProvenance = {
    status: 'missing' as const,
    label: 'Inference provenance not attached to card',
    detail:
      'Actual Firebase AI Logic inferenceSource is recorded per operation in diagnostics/session logs, not embedded in the Skill Card document.',
  };

  const publicationState = {
    status:
      skill.publicationStatus === 'published' || skill.remotePublished
        ? ('present' as const)
        : ('missing' as const),
    label: `${skill.publicationStatus}${skill.remotePublished ? ' · remotePublished' : ''}`,
    detail: `visibility=${skill.visibility}. Remote publish uses authenticated Firestore client writes of sanitized fields only.`,
  };

  const privacyClassification = {
    status: 'present' as const,
    label: 'Public Skill Card metadata surface',
    detail: options?.publicSurface
      ? 'Shown on a public/library surface. Private practice photos and learner history are excluded.'
      : 'Private photographs and practice attempts remain local-only and are never part of this passport.',
  };

  const versionLineage = integrityRecord?.parentContentHash
    ? {
        status: 'present' as const,
        label: 'Parent content hash recorded',
        detail: 'Lineage hash present. Not a signature of authorship.',
        parentContentHashPreview: `${integrityRecord.parentContentHash.slice(0, 16)}…`,
      }
    : {
        status: 'missing' as const,
        label: 'No parent hash',
        detail: `contentVersion ${skill.contentVersion}. Parent lineage optional for v1 cards.`,
      };

  const validationStatus = {
    status:
      qualityReport.overall === 'FAIL'
        ? ('failed' as const)
        : qualityReport.overall === 'PASS'
          ? ('verified' as const)
          : ('present' as const),
    label: `Quality Gate ${qualityReport.overall}`,
    detail: `${qualityReport.validation.hardFailures.length} hard failure(s), ${qualityReport.validation.warnings.length} warning(s).`,
    overall: qualityReport.overall,
  };

  return {
    skillId: skill.id,
    contentVersion: skill.contentVersion,
    schemaVersion: skill.schemaVersion,
    generationOrigin,
    reviewStatus,
    expertValidation,
    contentIntegrity,
    approvedEvidenceRefs,
    inferenceProvenance,
    publicationState,
    privacyClassification,
    versionLineage,
    validationStatus,
    disclaimer:
      'Evidence Passport summarizes structural provenance. It is not accreditation, certification, or proof of real-world correctness.',
    qualityReport,
  };
}

export function serializeEvidencePassportForExport(passport: EvidencePassport): string {
  const { qualityReport: _q, ...portable } = passport;
  return JSON.stringify(
    {
      format: 'tot-evidence-passport',
      formatVersion: 1,
      exportedAt: new Date().toISOString(),
      passport: portable,
      note: 'Integrity hashes detect corruption; they are not digital signatures.',
    },
    null,
    2,
  );
}
