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
  type Firestore,
} from 'firebase/firestore';
import type { Skill } from '../../domain/schemas';
import { getFirebaseRuntime } from '../firebase/app';
import { getConsentDecision } from '../persistence/db';
import { assertNoPrivatePayload, sanitizeSkillForFirestore } from './sanitize-skill';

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

  const sanitized = sanitizeSkillForFirestore({
    ...params.skill,
    authorId: uid,
    publicationStatus: 'published',
    visibility: params.skill.visibility === 'private' ? 'unlisted' : params.skill.visibility,
    updatedAt: new Date().toISOString(),
  });
  assertNoPrivatePayload(sanitized);

  const skillRef = doc(db, 'skills', sanitized.id);
  const existing = await getDoc(skillRef);
  if (existing.exists() && existing.data()?.authorId && existing.data()?.authorId !== uid) {
    throw new Error('Forbidden: skill is owned by another user.');
  }

  const versionId = `v${sanitized.contentVersion}`;
  const versionRef = doc(db, 'skills', sanitized.id, 'versions', versionId);
  const versionExisting = await getDoc(versionRef);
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
  assertNoPrivatePayload(meta);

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
  assertNoPrivatePayload(versionPayload);

  // Rules require the skill parent to exist before version create (get() sees
  // pre-batch state). First publish: write meta, then version. Later publishes:
  // batch meta update + new immutable version together.
  if (!existing.exists()) {
    await setDoc(skillRef, meta);
    try {
      await setDoc(versionRef, versionPayload);
    } catch (err) {
      await setDoc(
        skillRef,
        { ...meta, publicationStatus: 'draft', updatedAt: new Date().toISOString() },
        { merge: true },
      );
      throw err;
    }
  } else {
    const batch = writeBatch(db);
    batch.set(skillRef, meta, { merge: true });
    batch.set(versionRef, versionPayload);
    await batch.commit();
  }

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
