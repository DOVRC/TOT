/**
 * Bounded Firestore rules tests via the Firebase Emulator Suite.
 * These validate local rules files only — not production-deployed rules.
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

const PROJECT_ID = 'tot-ai-44de9';
const ROOT = dirname(fileURLToPath(import.meta.url));
const RULES = readFileSync(resolve(ROOT, '../firestore.rules'), 'utf8');

let testEnv: RulesTestEnvironment;

function validCard(params: {
  id: string;
  authorId: string;
  contentVersion?: number;
  extra?: Record<string, unknown>;
}) {
  const contentVersion = params.contentVersion ?? 1;
  return {
    id: params.id,
    schemaVersion: 1,
    contentVersion,
    title: 'Skill',
    description: 'Description',
    category: 'general',
    difficulty: 'beginner',
    estimatedDurationMinutes: 15,
    materials: [],
    prerequisites: [],
    learningObjectives: [],
    authorId: params.authorId,
    visibility: 'public',
    publicationStatus: 'published',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    remotePublished: true,
    steps: [],
    ...(params.extra ?? {}),
  };
}

function validVersion(params: {
  skillId: string;
  authorId: string;
  contentVersion?: number;
  cardExtra?: Record<string, unknown>;
}) {
  const contentVersion = params.contentVersion ?? 1;
  return {
    versionId: `v${contentVersion}`,
    skillId: params.skillId,
    contentVersion,
    authorId: params.authorId,
    immutable: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    card: validCard({
      id: params.skillId,
      authorId: params.authorId,
      contentVersion,
      extra: params.cardExtra,
    }),
  };
}

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { rules: RULES, host: '127.0.0.1', port: 8080 },
  });
}, 120_000);

afterAll(async () => {
  await testEnv?.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

describe('firestore.rules (emulator)', () => {
  it('allows unauthenticated read of published public skills only', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'skills/pub1'), {
        id: 'pub1',
        title: 'Public',
        authorId: 'owner-a',
        visibility: 'public',
        publicationStatus: 'published',
        contentVersion: 1,
      });
      await setDoc(doc(db, 'skills/draft1'), {
        id: 'draft1',
        title: 'Draft',
        authorId: 'owner-a',
        visibility: 'private',
        publicationStatus: 'draft',
        contentVersion: 1,
      });
    });

    const anon = testEnv.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(anon, 'skills/pub1')));
    await assertFails(getDoc(doc(anon, 'skills/draft1')));
  });

  it('denies unauthenticated create/modify', async () => {
    const anon = testEnv.unauthenticatedContext().firestore();
    await assertFails(
      setDoc(doc(anon, 'skills/x'), {
        id: 'x',
        title: 'Nope',
        authorId: 'anon',
        visibility: 'public',
        publicationStatus: 'published',
        contentVersion: 1,
      }),
    );
  });

  it('denies user B modifying user A skill and blocks author reassignment', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'skills/owned'), {
        id: 'owned',
        title: 'Owned',
        authorId: 'user-a',
        visibility: 'public',
        publicationStatus: 'published',
        contentVersion: 1,
      });
    });

    const userB = testEnv.authenticatedContext('user-b').firestore();
    await assertFails(updateDoc(doc(userB, 'skills/owned'), { title: 'Hijacked' }));

    const userA = testEnv.authenticatedContext('user-a').firestore();
    await assertFails(updateDoc(doc(userA, 'skills/owned'), { authorId: 'user-b' }));
  });

  it('makes versions immutable and rejects private keys on create', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'skills/owned'), {
        id: 'owned',
        title: 'Owned',
        authorId: 'user-a',
        visibility: 'public',
        publicationStatus: 'published',
        contentVersion: 1,
      });
    });

    const userA = testEnv.authenticatedContext('user-a').firestore();
    await assertSucceeds(setDoc(doc(userA, 'skills/owned/versions/v1'), validVersion({ skillId: 'owned', authorId: 'user-a' })));
    await assertFails(
      updateDoc(doc(userA, 'skills/owned/versions/v1'), { card: { title: 'Changed' } }),
    );
    await assertFails(
      setDoc(doc(userA, 'skills/owned/versions/v2'), {
        ...validVersion({ skillId: 'owned', authorId: 'user-a', contentVersion: 2 }),
        localAssetKey: 'secret',
      }),
    );
  });

  it('denies unknown collections by default', async () => {
    const userA = testEnv.authenticatedContext('user-a').firestore();
    await assertFails(setDoc(doc(userA, 'secrets/x'), { value: 1 }));
  });

  it('denies anonymous reads of versions when skill is unpublished', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'skills/hidden'), {
        id: 'hidden',
        title: 'Hidden',
        authorId: 'user-a',
        visibility: 'public',
        publicationStatus: 'draft',
        contentVersion: 1,
      });
      await setDoc(doc(db, 'skills/hidden/versions/v1'), validVersion({ skillId: 'hidden', authorId: 'user-a' }));
    });

    const anon = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anon, 'skills/hidden/versions/v1')));
  });

  it('denies cross-user version creation', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'skills/owned'), {
        id: 'owned',
        title: 'Owned',
        authorId: 'user-a',
        visibility: 'public',
        publicationStatus: 'published',
        contentVersion: 1,
      });
    });

    const userB = testEnv.authenticatedContext('user-b').firestore();
    await assertFails(
      setDoc(doc(userB, 'skills/owned/versions/v9'), validVersion({ skillId: 'owned', authorId: 'user-b', contentVersion: 9 })),
    );
  });

  it('rejects unexpected skill metadata fields (server allowlist)', async () => {
    const userA = testEnv.authenticatedContext('user-a').firestore();
    await assertFails(
      setDoc(doc(userA, 'skills/bad'), {
        id: 'bad',
        title: 'Bad',
        authorId: 'user-a',
        visibility: 'public',
        publicationStatus: 'published',
        contentVersion: 1,
        localAssetKey: 'secret',
      }),
    );
    await assertFails(
      setDoc(doc(userA, 'skills/bad2'), {
        id: 'bad2',
        title: 'Bad2',
        authorId: 'user-a',
        visibility: 'public',
        publicationStatus: 'published',
        contentVersion: 1,
        unexpectedClientField: true,
      }),
    );
  });

  it('allows signed-in get of a missing skill document', async () => {
    const userA = testEnv.authenticatedContext('user-a').firestore();
    await assertSucceeds(getDoc(doc(userA, 'skills/does-not-exist-yet')));
  });

  it('allows atomic first publish batch via getAfter ownership checks', async () => {
    const userA = testEnv.authenticatedContext('user-a').firestore();
    const skillRef = doc(userA, 'skills/atomic1');
    const versionRef = doc(userA, 'skills/atomic1/versions/v1');
    const batch = writeBatch(userA);
    batch.set(skillRef, {
      id: 'atomic1',
      title: 'Atomic',
      authorId: 'user-a',
      visibility: 'public',
      publicationStatus: 'published',
      contentVersion: 1,
      schemaVersion: 1,
    });
    batch.set(versionRef, validVersion({ skillId: 'atomic1', authorId: 'user-a' }));
    await assertSucceeds(batch.commit());
  });

  it('rejects published meta without matching version in the same batch', async () => {
    const userA = testEnv.authenticatedContext('user-a').firestore();
    await assertFails(
      setDoc(doc(userA, 'skills/orphan'), {
        id: 'orphan',
        title: 'Orphan',
        authorId: 'user-a',
        visibility: 'public',
        publicationStatus: 'published',
        contentVersion: 1,
      }),
    );
  });

  it('unpublishing a skill removes public read of metadata and versions', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'skills/pub1'), {
        id: 'pub1',
        title: 'Public',
        authorId: 'user-a',
        visibility: 'public',
        publicationStatus: 'published',
        contentVersion: 1,
      });
      await setDoc(doc(db, 'skills/pub1/versions/v1'), validVersion({ skillId: 'pub1', authorId: 'user-a' }));
    });

    const owner = testEnv.authenticatedContext('user-a').firestore();
    await assertSucceeds(
      updateDoc(doc(owner, 'skills/pub1'), {
        publicationStatus: 'draft',
        id: 'pub1',
        title: 'Public',
        authorId: 'user-a',
        visibility: 'public',
        contentVersion: 1,
      }),
    );

    const anon = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anon, 'skills/pub1')));
    await assertFails(getDoc(doc(anon, 'skills/pub1/versions/v1')));
  });

  it('rejects unexpected nested card properties (nested allowlist gap closed)', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'skills/nested'), {
        id: 'nested',
        title: 'Nested',
        authorId: 'user-a',
        visibility: 'public',
        publicationStatus: 'published',
        contentVersion: 1,
      });
    });

    const userA = testEnv.authenticatedContext('user-a').firestore();
    await assertFails(
      setDoc(doc(userA, 'skills/nested/versions/v1'), {
        ...validVersion({ skillId: 'nested', authorId: 'user-a' }),
        card: {
          ...validCard({ id: 'nested', authorId: 'user-a' }),
          unexpectedPrivateField: 'private content',
        },
      }),
    );
  });

  it('rejects nested card localAssetKey and mismatched version identifiers', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'skills/nested2'), {
        id: 'nested2',
        title: 'Nested2',
        authorId: 'user-a',
        visibility: 'public',
        publicationStatus: 'published',
        contentVersion: 1,
      });
    });

    const userA = testEnv.authenticatedContext('user-a').firestore();
    await assertFails(
      setDoc(doc(userA, 'skills/nested2/versions/v1'), {
        ...validVersion({ skillId: 'nested2', authorId: 'user-a' }),
        card: {
          ...validCard({ id: 'nested2', authorId: 'user-a' }),
          localAssetKey: 'private-photo',
        },
      }),
    );

    await assertFails(
      setDoc(doc(userA, 'skills/nested2/versions/v1'), {
        ...validVersion({ skillId: 'nested2', authorId: 'user-a', contentVersion: 2 }),
        versionId: 'v1',
      }),
    );
  });

  it('rejects invalid contentVersion / schemaVersion / publicationStatus on meta', async () => {
    const userA = testEnv.authenticatedContext('user-a').firestore();
    const skillRef = doc(userA, 'skills/badmeta');
    const versionRef = doc(userA, 'skills/badmeta/versions/v1');

    const batchBadStatus = writeBatch(userA);
    batchBadStatus.set(skillRef, {
      id: 'badmeta',
      title: 'Bad',
      authorId: 'user-a',
      visibility: 'public',
      publicationStatus: 'live',
      contentVersion: 1,
    });
    batchBadStatus.set(versionRef, validVersion({ skillId: 'badmeta', authorId: 'user-a' }));
    await assertFails(batchBadStatus.commit());

    const batchBadSchema = writeBatch(userA);
    batchBadSchema.set(doc(userA, 'skills/badmeta2'), {
      id: 'badmeta2',
      title: 'Bad',
      authorId: 'user-a',
      visibility: 'public',
      publicationStatus: 'published',
      contentVersion: 1,
      schemaVersion: 99,
    });
    batchBadSchema.set(
      doc(userA, 'skills/badmeta2/versions/v1'),
      validVersion({ skillId: 'badmeta2', authorId: 'user-a' }),
    );
    await assertFails(batchBadSchema.commit());
  });

  it('rejects card author / contentVersion mismatch against version envelope', async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'skills/mismatch'), {
        id: 'mismatch',
        title: 'Mismatch',
        authorId: 'user-a',
        visibility: 'public',
        publicationStatus: 'published',
        contentVersion: 1,
      });
    });

    const userA = testEnv.authenticatedContext('user-a').firestore();
    await assertFails(
      setDoc(doc(userA, 'skills/mismatch/versions/v1'), {
        ...validVersion({ skillId: 'mismatch', authorId: 'user-a' }),
        card: validCard({ id: 'mismatch', authorId: 'user-a', contentVersion: 2 }),
      }),
    );
    await assertFails(
      setDoc(doc(userA, 'skills/mismatch/versions/v1'), {
        ...validVersion({ skillId: 'mismatch', authorId: 'user-a' }),
        card: validCard({ id: 'other-skill', authorId: 'user-a' }),
      }),
    );
  });
});
