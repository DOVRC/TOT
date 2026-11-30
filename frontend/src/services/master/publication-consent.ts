import { z } from 'zod';
import type { Skill } from '../../domain/schemas';
import { consentDecisionSchema } from '../../domain/schemas';
import { saveConsentDecision } from '../persistence/db';
import { createId, sha256Hex } from './ids';

export const publicationConsentSchema = z.object({
  id: z.string().min(1),
  skillId: z.string().min(1),
  authorId: z.string().min(1),
  approved: z.literal(true),
  photographsIncluded: z.literal(false),
  practiceDataIncluded: z.literal(false),
  decidedAt: z.string().datetime(),
  summary: z.string().min(1),
});

export type PublicationConsent = z.infer<typeof publicationConsentSchema>;

/**
 * Explicit human consent to publish Skill Card metadata remotely.
 * Separate from cloud synthesis consent (master.skill_card_cloud_synthesis).
 */
export async function createPublicationConsent(params: {
  skill: Skill;
  authorId: string;
}): Promise<PublicationConsent> {
  if (!params.skill.humanApprovedAt && params.skill.publicationStatus !== 'in_review') {
    throw new Error('Skill Card must be human-approved before publication consent.');
  }

  const decidedAt = new Date().toISOString();
  const summary =
    'I authorize publishing this Skill Card metadata and immutable version to Firestore. No private photographs or practice assessments are included.';
  // Bind consent to exact Skill Card identity + contentVersion. Any later edit
  // that bumps contentVersion invalidates this fingerprint for re-publication.
  const boundPayload = {
    skillId: params.skill.id,
    contentVersion: params.skill.contentVersion,
    title: params.skill.title,
    schemaVersion: params.skill.schemaVersion,
    stepIds: params.skill.steps.map((s) => s.id),
    photographsIncluded: false as const,
    practiceDataIncluded: false as const,
  };
  const payloadPreview = JSON.stringify(boundPayload);
  const contentFingerprint = await sha256Hex(
    `skill_card_remote_publication|${payloadPreview}|${params.authorId}`,
  );

  const decision = consentDecisionSchema.parse({
    id: createId('pubconsent'),
    subject: 'skill_card_remote_publication',
    draftId: params.skill.id,
    contentFingerprint,
    contentVersion: params.skill.contentVersion,
    classification: 'PUBLIC',
    approvedForCloud: true,
    decidedAt,
    summaryShownToUser: summary,
    payloadPreview,
    invalidated: false,
  });
  await saveConsentDecision(decision);

  return publicationConsentSchema.parse({
    id: decision.id,
    skillId: params.skill.id,
    authorId: params.authorId,
    approved: true,
    photographsIncluded: false,
    practiceDataIncluded: false,
    decidedAt,
    summary,
  });
}
