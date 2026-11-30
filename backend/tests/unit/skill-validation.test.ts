import { describe, expect, it } from 'vitest';
import { validateSkillCard, assertPublicationEligible } from '../../src/domain/skill-validation.js';

const baseSkill = {
  id: 'skill-1',
  schemaVersion: 1 as const,
  contentVersion: 1,
  title: 'Tie a clove hitch',
  description: 'Secure a line to a spar',
  category: 'knots',
  difficulty: 'beginner' as const,
  estimatedDurationMinutes: 12,
  materials: ['rope'],
  prerequisites: [],
  authorId: 'author-1',
  visibility: 'public' as const,
  publicationStatus: 'draft' as const,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  steps: [
    {
      id: 'step-1',
      order: 0,
      title: 'Form the hitch',
      instructions: 'Loop and tuck',
      correctExamples: [],
      incorrectExamples: [],
      acceptanceCriteria: [
        {
          id: 'c1',
          description: 'Working end exits correctly',
          observableEvidence: 'Working end visible below standing part',
          expertApproved: true,
          sourceObservationIds: ['obs-1'],
        },
      ],
      commonMistakes: [],
      progressiveHints: [],
    },
  ],
};

describe('skill-validation', () => {
  it('passes a well-formed skill card', () => {
    const report = validateSkillCard(baseSkill);
    expect(report.ok).toBe(true);
    expect(report.hardFailures).toHaveLength(0);
  });

  it('fails when private keys are present', () => {
    const report = validateSkillCard({ ...baseSkill, practiceAttempts: [] });
    expect(report.ok).toBe(false);
    expect(report.hardFailures.some((c) => c.id === 'privacy_forbidden_keys')).toBe(true);
  });

  it('requires humanApprovedAt for publication eligibility', () => {
    const report = assertPublicationEligible(baseSkill);
    expect(report.ok).toBe(false);
    expect(report.hardFailures.some((c) => c.id === 'human_approved_required')).toBe(true);
  });
});
