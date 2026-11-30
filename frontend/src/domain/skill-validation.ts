import { skillSchema, type Skill } from './schemas';

export type SkillCheckSeverity = 'PASS' | 'WARNING' | 'FAIL' | 'NOT_VERIFIED';

export type SkillCheckResult = {
  id: string;
  label: string;
  severity: SkillCheckSeverity;
  /** deterministic = structural/schema; semantic = judgmental/advisory */
  kind: 'deterministic' | 'semantic';
  detail: string;
};

export type SkillValidationReport = {
  ok: boolean;
  hardFailures: SkillCheckResult[];
  warnings: SkillCheckResult[];
  checks: SkillCheckResult[];
};

function fail(id: string, label: string, detail: string, kind: 'deterministic' | 'semantic' = 'deterministic'): SkillCheckResult {
  return { id, label, severity: 'FAIL', kind, detail };
}

function warn(id: string, label: string, detail: string, kind: 'deterministic' | 'semantic' = 'deterministic'): SkillCheckResult {
  return { id, label, severity: 'WARNING', kind, detail };
}

function pass(id: string, label: string, detail: string, kind: 'deterministic' | 'semantic' = 'deterministic'): SkillCheckResult {
  return { id, label, severity: 'PASS', kind, detail };
}

function notVerified(id: string, label: string, detail: string): SkillCheckResult {
  return { id, label, severity: 'NOT_VERIFIED', kind: 'semantic', detail };
}

/** Collect ids and report duplicates. */
function findDuplicateIds(ids: string[]): string[] {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) dupes.add(id);
    seen.add(id);
  }
  return [...dupes];
}

/**
 * Deterministic Skill Card validation reusable by frontend (and mirrorable by backend).
 * Structural validation does NOT certify real-world technique correctness.
 */
export function validateSkillCard(skill: unknown): SkillValidationReport {
  const checks: SkillCheckResult[] = [];

  const parsed = skillSchema.safeParse(skill);
  if (!parsed.success) {
    checks.push(
      fail(
        'schema',
        'Schema validity',
        parsed.error.issues
          .slice(0, 8)
          .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
          .join('; '),
      ),
    );
    return {
      ok: false,
      hardFailures: checks.filter((c) => c.severity === 'FAIL'),
      warnings: [],
      checks,
    };
  }

  const s = parsed.data;
  checks.push(pass('schema', 'Schema validity', `schemaVersion ${s.schemaVersion} parsed successfully.`));

  if (s.schemaVersion !== 1) {
    checks.push(fail('schema_version', 'Version compatibility', `Unsupported schemaVersion ${s.schemaVersion}.`));
  } else {
    checks.push(pass('schema_version', 'Version compatibility', 'schemaVersion 1 supported.'));
  }

  if (!s.steps.length) {
    checks.push(fail('steps_required', 'Required fields', 'Skill Card must include at least one step.'));
  } else {
    checks.push(pass('steps_required', 'Required fields', `${s.steps.length} step(s) present.`));
  }

  const stepIds = s.steps.map((st) => st.id);
  const stepDupes = findDuplicateIds(stepIds);
  if (stepDupes.length) {
    checks.push(fail('step_id_unique', 'Identifier uniqueness', `Duplicate step ids: ${stepDupes.join(', ')}`));
  } else {
    checks.push(pass('step_id_unique', 'Identifier uniqueness', 'Step ids are unique.'));
  }

  const criterionIds: string[] = [];
  const exampleIds: string[] = [];
  let criteriaCount = 0;
  let criteriaMissingObservable = 0;
  let criteriaWithoutProvenance = 0;
  let unapprovedCriteria = 0;

  for (const step of s.steps) {
    for (const ex of [...step.correctExamples, ...step.incorrectExamples]) {
      exampleIds.push(ex.id);
      if (ex.localAssetKey) {
        checks.push(
          fail(
            'privacy_example_asset',
            'Privacy boundaries',
            `Example ${ex.id} still references localAssetKey; private photos must not travel with portable/public cards.`,
          ),
        );
      }
    }
    for (const c of step.acceptanceCriteria) {
      criteriaCount += 1;
      criterionIds.push(c.id);
      if (!c.observableEvidence?.trim()) criteriaMissingObservable += 1;
      if (!c.sourceObservationIds?.length) criteriaWithoutProvenance += 1;
      if (!c.expertApproved) unapprovedCriteria += 1;
      if (c.stepId && c.stepId !== step.id && !stepIds.includes(c.stepId)) {
        checks.push(
          fail(
            'criterion_step_ref',
            'Reference integrity',
            `Criterion ${c.id} references unknown stepId ${c.stepId}.`,
          ),
        );
      }
    }
  }

  const criterionDupes = findDuplicateIds(criterionIds);
  if (criterionDupes.length) {
    checks.push(
      fail('criterion_id_unique', 'Identifier uniqueness', `Duplicate criterion ids: ${criterionDupes.join(', ')}`),
    );
  } else if (criterionIds.length) {
    checks.push(pass('criterion_id_unique', 'Identifier uniqueness', 'Criterion ids are unique.'));
  }

  const exampleDupes = findDuplicateIds(exampleIds);
  if (exampleDupes.length) {
    checks.push(fail('example_id_unique', 'Identifier uniqueness', `Duplicate example ids: ${exampleDupes.join(', ')}`));
  } else if (exampleIds.length) {
    checks.push(pass('example_id_unique', 'Identifier uniqueness', 'Example ids are unique.'));
  }

  if (criteriaCount === 0) {
    checks.push(fail('criteria_required', 'Evidence requirements', 'At least one acceptance criterion is required.'));
  } else {
    checks.push(pass('criteria_required', 'Evidence requirements', `${criteriaCount} criterion(s) present.`));
  }

  if (criteriaMissingObservable > 0) {
    checks.push(
      fail(
        'observable_evidence',
        'Criterion observability',
        `${criteriaMissingObservable} criterion(s) lack observableEvidence.`,
      ),
    );
  } else if (criteriaCount > 0) {
    checks.push(pass('observable_evidence', 'Criterion observability', 'All criteria declare observableEvidence.'));
  }

  if (criteriaWithoutProvenance > 0) {
    checks.push(
      warn(
        'provenance_coverage',
        'Provenance coverage',
        `${criteriaWithoutProvenance}/${criteriaCount} criterion(s) have empty sourceObservationIds. Compatible with older/fixture cards; prefer linking approved observations.`,
      ),
    );
  } else if (criteriaCount > 0) {
    checks.push(pass('provenance_coverage', 'Provenance coverage', 'All criteria reference sourceObservationIds.'));
  }

  if (unapprovedCriteria > 0) {
    checks.push(
      warn(
        'expert_approval',
        'Author approval',
        `${unapprovedCriteria} criterion(s) are not expertApproved. Structural only — not independent expert validation.`,
      ),
    );
  }

  // Publication eligibility (hard only when caller requests publish; still reported here).
  if (s.publicationStatus === 'published' && !s.humanApprovedAt) {
    checks.push(
      warn(
        'publication_human_approved',
        'Publication consent readiness',
        'publicationStatus is published but humanApprovedAt is missing (legacy/fixture path). Prefer explicit human approval timestamps.',
      ),
    );
  }

  if (!s.title.trim() || !s.description.trim()) {
    checks.push(fail('title_description', 'Required fields', 'Title and description are required.'));
  }

  checks.push(
    notVerified(
      'real_world_correctness',
      'Real-world technique correctness',
      'Structural validation does not certify that the skill is correct in the physical world.',
    ),
  );

  const hardFailures = checks.filter((c) => c.severity === 'FAIL');
  const warnings = checks.filter((c) => c.severity === 'WARNING');
  return {
    ok: hardFailures.length === 0,
    hardFailures,
    warnings,
    checks,
  };
}

/** Hard gates that should block remote publication. */
export function assertPublicationEligible(skill: Skill): SkillValidationReport {
  const report = validateSkillCard(skill);
  const extra: SkillCheckResult[] = [];

  if (!skill.humanApprovedAt && skill.publicationStatus !== 'published') {
    // Allow fixtures already marked published for local demo; block drafts without approval.
    extra.push(
      fail(
        'human_approved_required',
        'Publication eligibility',
        'Remote publication requires humanApprovedAt (author-reviewed Skill Card).',
      ),
    );
  }

  if (skill.visibility === 'private') {
    extra.push(
      warn(
        'visibility_private',
        'Publication eligibility',
        'Private visibility will be coerced to unlisted on Firestore publish path.',
      ),
    );
  }

  const merged = [...report.checks, ...extra];
  const hardFailures = merged.filter((c) => c.severity === 'FAIL');
  return {
    ok: hardFailures.length === 0,
    hardFailures,
    warnings: merged.filter((c) => c.severity === 'WARNING'),
    checks: merged,
  };
}
