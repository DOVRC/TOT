import Dexie, { type Table } from 'dexie';
import type {
  ConsentDecision,
  DownloadManifest,
  InferenceRecord,
  PracticeAttempt,
  PracticeFeedback,
  Skill,
  SkillDraft,
  SynchronizationOperation,
} from '../../domain/schemas';
import {
  consentDecisionSchema,
  downloadManifestSchema,
  inferenceRecordSchema,
  practiceAttemptSchema,
  practiceFeedbackSchema,
  skillDraftSchema,
  skillSchema,
  synchronizationOperationSchema,
} from '../../domain/schemas';

export type StoredSkill = Skill & { fixture?: boolean; localOnly?: boolean };
export type PrivateBlobRecord = {
  id: string;
  kind: 'practice_photo' | 'expert_draft_photo';
  mimeType: string;
  blob: Blob;
  createdAt: string;
  neverSync: true;
  draftId?: string;
  exampleId?: string;
};

class TotDatabase extends Dexie {
  skills!: Table<StoredSkill, string>;
  skillDrafts!: Table<SkillDraft, string>;
  consentDecisions!: Table<ConsentDecision, string>;
  downloadManifests!: Table<DownloadManifest, string>;
  practiceAttempts!: Table<PracticeAttempt, string>;
  practiceFeedback!: Table<PracticeFeedback, string>;
  privateBlobs!: Table<PrivateBlobRecord, string>;
  syncQueue!: Table<SynchronizationOperation, string>;
  inferenceRecords!: Table<InferenceRecord, string>;

  constructor() {
    super('tot-local-db');
    this.version(1).stores({
      skills: 'id, publicationStatus, updatedAt',
      downloadManifests: 'skillId, downloadedAt',
      practiceAttempts: 'id, skillId, stepId, createdAt',
      privateBlobs: 'id, kind, createdAt',
      syncQueue: 'id, status, createdAt',
      inferenceRecords: 'id, operation, createdAt',
    });
    this.version(2).stores({
      skills: 'id, publicationStatus, updatedAt, category, title',
      skillDrafts: 'id, updatedAt, stage',
      consentDecisions: 'id, draftId, decidedAt',
      downloadManifests: 'skillId, downloadedAt',
      practiceAttempts: 'id, skillId, stepId, createdAt',
      privateBlobs: 'id, kind, createdAt, draftId, exampleId',
      syncQueue: 'id, status, createdAt',
      inferenceRecords: 'id, operation, createdAt',
    });
    this.version(3).stores({
      skills: 'id, publicationStatus, updatedAt, category, title',
      skillDrafts: 'id, updatedAt, stage',
      consentDecisions: 'id, draftId, decidedAt',
      downloadManifests: 'skillId, downloadedAt',
      practiceAttempts: 'id, skillId, stepId, createdAt',
      practiceFeedback: 'attemptId, skillId, stepId, createdAt',
      privateBlobs: 'id, kind, createdAt, draftId, exampleId',
      syncQueue: 'id, status, createdAt',
      inferenceRecords: 'id, operation, createdAt',
    });
  }
}

export const totDb = new TotDatabase();

export async function upsertDownloadedSkill(
  skill: Skill,
  fixture = false,
  localOnly = false,
): Promise<void> {
  const parsed = skillSchema.parse(skill);
  await totDb.skills.put({ ...parsed, fixture, localOnly });
  await totDb.downloadManifests.put(
    downloadManifestSchema.parse({
      skillId: parsed.id,
      contentVersion: parsed.contentVersion,
      downloadedAt: new Date().toISOString(),
      assetsReady: true,
      offlineReady: true,
    }),
  );
}

export async function listDownloadedSkills(): Promise<StoredSkill[]> {
  return totDb.skills.toArray();
}

export async function getDownloadManifest(skillId: string): Promise<DownloadManifest | undefined> {
  const raw = await totDb.downloadManifests.get(skillId);
  return raw ? downloadManifestSchema.parse(raw) : undefined;
}

export async function upsertDownloadManifest(
  partial: Pick<
    DownloadManifest,
    'skillId' | 'contentVersion' | 'downloadedAt' | 'offlineReady'
  > & {
    assetsReady?: boolean;
  },
): Promise<DownloadManifest> {
  const parsed = downloadManifestSchema.parse({
    assetsReady: partial.assetsReady ?? true,
    offlineReady: partial.offlineReady,
    skillId: partial.skillId,
    contentVersion: partial.contentVersion,
    downloadedAt: partial.downloadedAt,
  });
  await totDb.downloadManifests.put(parsed);
  return parsed;
}

export async function getSkillById(id: string): Promise<StoredSkill | undefined> {
  return totDb.skills.get(id);
}

export async function saveSkillDraft(draft: SkillDraft): Promise<SkillDraft> {
  const parsed = skillDraftSchema.parse(draft);
  await totDb.skillDrafts.put(parsed);
  return parsed;
}

export async function getSkillDraft(id: string): Promise<SkillDraft | undefined> {
  return totDb.skillDrafts.get(id);
}

export async function listSkillDrafts(): Promise<SkillDraft[]> {
  return totDb.skillDrafts.orderBy('updatedAt').reverse().toArray();
}

export async function deleteSkillDraft(id: string): Promise<void> {
  await totDb.skillDrafts.delete(id);
}

export async function saveConsentDecision(decision: ConsentDecision): Promise<ConsentDecision> {
  const parsed = consentDecisionSchema.parse(decision);
  await totDb.consentDecisions.put(parsed);
  return parsed;
}

export async function getConsentDecision(id: string): Promise<ConsentDecision | undefined> {
  return totDb.consentDecisions.get(id);
}

export async function savePrivateBlob(record: PrivateBlobRecord): Promise<void> {
  if (!record.neverSync) {
    throw new Error('Private blobs must set neverSync=true');
  }
  await totDb.privateBlobs.put(record);
}

export async function getPrivateBlob(id: string): Promise<PrivateBlobRecord | undefined> {
  return totDb.privateBlobs.get(id);
}

export async function deletePrivateBlob(id: string): Promise<void> {
  await totDb.privateBlobs.delete(id);
}

export async function enqueueSyncOperation(op: SynchronizationOperation): Promise<void> {
  const parsed = synchronizationOperationSchema.parse(op);
  if (parsed.containsPrivateMedia) {
    throw new Error('Private media cannot enter the sync queue');
  }
  await totDb.syncQueue.put(parsed);
}

export async function savePracticeAttempt(attempt: PracticeAttempt): Promise<PracticeAttempt> {
  const parsed = practiceAttemptSchema.parse(attempt);
  await totDb.practiceAttempts.put(parsed);
  return parsed;
}

export async function listPracticeAttempts(skillId?: string): Promise<PracticeAttempt[]> {
  if (skillId) {
    return totDb.practiceAttempts.where('skillId').equals(skillId).reverse().sortBy('createdAt');
  }
  return totDb.practiceAttempts.orderBy('createdAt').reverse().toArray();
}

export async function savePracticeFeedback(feedback: PracticeFeedback): Promise<PracticeFeedback> {
  const parsed = practiceFeedbackSchema.parse(feedback);
  await totDb.practiceFeedback.put(parsed);
  return parsed;
}

export async function getPracticeFeedback(
  attemptId: string,
): Promise<PracticeFeedback | undefined> {
  return totDb.practiceFeedback.get(attemptId);
}

export async function clearLocalProductData(): Promise<void> {
  await Promise.all([
    totDb.skills.clear(),
    totDb.skillDrafts.clear(),
    totDb.consentDecisions.clear(),
    totDb.downloadManifests.clear(),
    totDb.practiceAttempts.clear(),
    totDb.practiceFeedback.clear(),
    totDb.privateBlobs.clear(),
    totDb.syncQueue.clear(),
    totDb.inferenceRecords.clear(),
  ]);
}

export async function validateStoredShapes(): Promise<boolean> {
  const skills = await totDb.skills.toArray();
  for (const skill of skills) {
    skillSchema.parse(skill);
  }
  const drafts = await totDb.skillDrafts.toArray();
  for (const draft of drafts) {
    skillDraftSchema.parse(draft);
  }
  const consents = await totDb.consentDecisions.toArray();
  for (const consent of consents) {
    consentDecisionSchema.parse(consent);
  }
  const manifests = await totDb.downloadManifests.toArray();
  for (const manifest of manifests) {
    downloadManifestSchema.parse(manifest);
  }
  const attempts = await totDb.practiceAttempts.toArray();
  for (const attempt of attempts) {
    practiceAttemptSchema.parse(attempt);
  }
  const records = await totDb.inferenceRecords.toArray();
  for (const record of records) {
    inferenceRecordSchema.parse(record);
  }
  return true;
}
