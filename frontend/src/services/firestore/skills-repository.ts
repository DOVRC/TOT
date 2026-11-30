import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
  where,
  type DocumentReference,
  type DocumentSnapshot,
  type Firestore,
} from 'firebase/firestore';
import type { Skill } from '../../domain/schemas';
import { buildSkillQualityReport } from '../../domain/skill-quality-gate';
import { getFirebaseRuntime } from '../firebase/app';
import { getConsentDecision } from '../persistence/db';
import {
  assertNoForbiddenPrivateKeys,
  assertNoPrivatePayload,
  sanitizeSkillForFirestore,
} from './sanitize-skill';

/**
 * Rules that require resource.data deny get on missing docs. Treat that as absent
 * so first-publish ownership checks can proceed to the atomic write batch.
 */
async function getDocOrAbsent(ref: DocumentReference): Promise<DocumentSnapshot> {
  try {
    return await getDoc(ref);
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code: unknown }).code)
        : '';
    if (code === 'permission-denied') {
      return {
        exists: () => false,
        data: () => undefined,
      } as unknown as DocumentSnapshot;
    }
    throw err;
  }
}

export type PublishedSkillMeta = {
  id: string;
  title: string;
  description: string;
  category: string;
  visibility: 'public' | 'unlisted' | 'private';
  publicationStatus: string;
  authorId: string;
  contentVersion: number;
  updatedAt: string;
};

function requireFirestore(): Firestore {
  const runtime = getFirebaseRuntime();
  if (runtime.status !== 'ready') {
    throw new Error(
      runtime.status === 'not_configured'
        ? 'Firebase is not configured.'
        : `Firebase unavailable: ${runtime.message}`,
    );
  }
  return getFirestore(runtime.app);
}

function requireUid(): string {
  const runtime = getFirebaseRuntime();
  if (runtime.status !== 'ready' || !runtime.auth.currentUser) {
    throw new Error('Authentication required to publish skills.');
  }
  return runtime.auth.currentUser.uid;
}

/**
 * Publish a human-approved Skill Card metadata + immutable version document.
 * Client write path; security rules must enforce ownership. Never includes private photos.
 */
export async function publishSkillToFirestore(params: {
  skill: Skill;
  publicationConsentId: string;
}): Promise<{ skillId: string; versionId: string }> {
  const uid = requireUid();
  const db = requireFirestore();

  const consent = await getConsentDecision(params.publicationConsentId);
  if (!consent || consent.subject !== 'skill_card_remote_publication') {
    throw new Error('Valid skill_card_remote_publication consent is required.');
  }
  if (consent.invalidated) {
    throw new Error('Publication consent was invalidated; create a new consent after edits.');
  }
  if (consent.contentVersion !== params.skill.contentVersion) {
    throw new Error(
      'Publication consent is bound to a different contentVersion; re-consent after Skill Card changes.',
    );
  }
  if (consent.draftId !== params.skill.id) {
    throw new Error('Publication consent skillId does not match the Skill Card being published.');
  }

  const quality = await buildSkillQualityReport(params.skill, { forPublication: true });
  if (!quality.mayPublish || quality.publication.hardBlock) {
    throw new Error(
      `Skill Quality Gate blocked publication: ${quality.validation.hardFailures.map((f) => f.detail).join(' | ') || quality.integrity.detail}`,
    );
  }

  const sanitized = sanitizeSkillForFirestore({
    ...params.skill,
    authorId: uid,
    publicationStatus: 'published',
    visibility: params.skill.visibility === 'private' ? 'unlisted' : params.skill.visibility,
    updatedAt: new Date().toISOString(),
  });
  assertNoPrivatePayload(sanitized);

  const skillRef = doc(db, 'skills', sanitized.id);
  const existing = await getDocOrAbsent(skillRef);
  if (existing.exists() && existing.data()?.authorId && existing.data()?.authorId !== uid) {
    throw new Error('Forbidden: skill is owned by another user.');
  }

  const versionId = `v${sanitized.contentVersion}`;
  const versionRef = doc(db, 'skills', sanitized.id, 'versions', versionId);
  const versionExisting = await getDocOrAbsent(versionRef);
  if (versionExisting.exists()) {
    throw new Error(`Version ${versionId} already exists and is immutable.`);
  }

  const meta = {
    id: sanitized.id,
    title: sanitized.title,
    description: sanitized.description,
    category: sanitized.category,
    difficulty: sanitized.difficulty,
    visibility: sanitized.visibility,
    publicationStatus: 'published' as const,
    authorId: uid,
    contentVersion: sanitized.contentVersion,
    schemaVersion: sanitized.schemaVersion,
    publicationConsentId: params.publicationConsentId,
    updatedAt: sanitized.updatedAt,
    createdAt: sanitized.createdAt,
    serverUpdatedAt: serverTimestamp(),
  };
  // Meta/version envelopes include publicationConsentId + timestamps — not Skill keys.
  assertNoForbiddenPrivateKeys(meta);

  const versionPayload = {
    versionId,
    skillId: sanitized.id,
    contentVersion: sanitized.contentVersion,
    authorId: uid,
    card: sanitized,
    createdAt: sanitized.updatedAt,
    serverCreatedAt: serverTimestamp(),
    immutable: true as const,
    publicationConsentId: params.publicationConsentId,
  };
  assertNoForbiddenPrivateKeys(versionPayload);

  // Atomic meta + immutable version via writeBatch. Rules use getAfter/existsAfter
  // so first publish and subsequent versions both succeed as one batch.
  const batch = writeBatch(db);
  batch.set(skillRef, meta, { merge: existing.exists() });
  batch.set(versionRef, versionPayload);
  await batch.commit();

  // Owner profile stub (no private practice data).
  await setDoc(
    doc(db, 'users', uid),
    {
      uid,
      updatedAt: sanitized.updatedAt,
      serverUpdatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  return { skillId: sanitized.id, versionId };
}

/**
 * Soft-unpublish: set publicationStatus to archived so Community discovery
 * no longer returns the skill. Immutable version documents are retained.
 * Owner-only; does not delete unrelated documents.
 */
export async function unpublishSkillFromFirestore(skillId: string): Promise<void> {
  const uid = requireUid();
  const db = requireFirestore();
  const skillRef = doc(db, 'skills', skillId);
  const existing = await getDoc(skillRef);
  if (!existing.exists()) {
    throw new Error(`Skill ${skillId} was not found in Firestore.`);
  }
  const data = existing.data();
  if (data?.authorId && data.authorId !== uid) {
    throw new Error('Forbidden: only the owner can unpublish this skill.');
  }
  await setDoc(
    skillRef,
    {
      publicationStatus: 'archived',
      updatedAt: new Date().toISOString(),
      serverUpdatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function listPublishedSkillsFromFirestore(): Promise<PublishedSkillMeta[]> {
  const db = requireFirestore();
  const q = query(
    collection(db, 'skills'),
    where('visibility', '==', 'public'),
    where('publicationStatus', '==', 'published'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: String(data.id ?? d.id),
      title: String(data.title ?? ''),
      description: String(data.description ?? ''),
      category: String(data.category ?? ''),
      visibility: (data.visibility as PublishedSkillMeta['visibility']) ?? 'public',
      publicationStatus: String(data.publicationStatus ?? ''),
      authorId: String(data.authorId ?? ''),
      contentVersion: Number(data.contentVersion ?? 1),
      updatedAt: String(data.updatedAt ?? ''),
    };
  });
}

export async function getPublishedSkillVersion(
  skillId: string,
  versionId: string,
): Promise<Skill | null> {
  const db = requireFirestore();
  const snap = await getDoc(doc(db, 'skills', skillId, 'versions', versionId));
  if (!snap.exists()) return null;
  const card = snap.data()?.card;
  if (!card) return null;
  assertNoPrivatePayload(card);
  return card as Skill;
}
