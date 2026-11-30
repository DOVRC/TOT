import type {
  PublicSkillSummary,
  PublicSkillVersionSummary,
  Skill,
} from '../domain/skill.js';
import { isFirebaseAdminReady, getFirestoreOrThrow } from '../integrations/firebase/admin.js';

export type ListPublicSkillsParams = {
  limit: number;
  cursor?: string;
};

export type ListPublicSkillsResult = {
  items: PublicSkillSummary[];
  nextCursor: string | null;
  persistenceAvailable: boolean;
  source: 'firestore' | 'memory' | 'unavailable';
};

export interface SkillRepository {
  listPublic(params: ListPublicSkillsParams): Promise<ListPublicSkillsResult>;
  getPublicById(id: string): Promise<PublicSkillSummary | null>;
  listPublicVersions(id: string): Promise<PublicSkillVersionSummary[] | null>;
  /** Test/helpers only — never used for production privileged writes via HTTP. */
  create(skill: Skill): Promise<Skill>;
  update(id: string, patch: Partial<Skill>): Promise<Skill | null>;
  getById(id: string): Promise<Skill | null>;
}

function isPublicPublished(data: Record<string, unknown> | undefined): boolean {
  return data?.visibility === 'public' && data?.publicationStatus === 'published';
}

function toPublicSummary(id: string, data: Record<string, unknown>): PublicSkillSummary | null {
  if (!isPublicPublished(data as Record<string, unknown>)) return null;
  if (typeof data.authorId !== 'string' || typeof data.title !== 'string') return null;
  const contentVersion = Number(data.contentVersion);
  if (!Number.isInteger(contentVersion) || contentVersion < 1) return null;
  return {
    id,
    title: data.title,
    description: typeof data.description === 'string' ? data.description : undefined,
    category: typeof data.category === 'string' ? data.category : undefined,
    difficulty:
      data.difficulty === 'beginner' ||
      data.difficulty === 'intermediate' ||
      data.difficulty === 'advanced'
        ? data.difficulty
        : undefined,
    visibility: 'public',
    publicationStatus: 'published',
    authorId: data.authorId,
    contentVersion,
    schemaVersion: typeof data.schemaVersion === 'number' ? data.schemaVersion : undefined,
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
    createdAt: typeof data.createdAt === 'string' ? data.createdAt : undefined,
  };
}

/**
 * In-memory adapter for isolated automated tests only.
 */
export class InMemorySkillRepository implements SkillRepository {
  private readonly skills = new Map<string, Skill>();
  private readonly versions = new Map<string, PublicSkillVersionSummary[]>();

  async listPublic(params: ListPublicSkillsParams): Promise<ListPublicSkillsResult> {
    const all = [...this.skills.values()]
      .filter((skill) => skill.visibility === 'public' && skill.publicationStatus === 'published')
      .sort((a, b) => a.id.localeCompare(b.id));
    const start = params.cursor ? all.findIndex((s) => s.id > params.cursor!) : 0;
    const sliceStart = start < 0 ? all.length : start === 0 && !params.cursor ? 0 : start;
    const page = all.slice(sliceStart, sliceStart + params.limit);
    const last = page[page.length - 1];
    const hasMore = sliceStart + params.limit < all.length;
    return {
      items: page.map((s) => ({
        id: s.id,
        title: s.title,
        description: s.description,
        category: s.category,
        difficulty: s.difficulty,
        visibility: 'public' as const,
        publicationStatus: 'published' as const,
        authorId: s.authorId,
        contentVersion: s.contentVersion,
        schemaVersion: s.schemaVersion,
        updatedAt: s.updatedAt,
        createdAt: s.createdAt,
      })),
      nextCursor: hasMore && last ? last.id : null,
      persistenceAvailable: true,
      source: 'memory',
    };
  }

  async getPublicById(id: string): Promise<PublicSkillSummary | null> {
    const skill = this.skills.get(id);
    if (!skill || skill.visibility !== 'public' || skill.publicationStatus !== 'published') {
      return null;
    }
    return {
      id: skill.id,
      title: skill.title,
      description: skill.description,
      category: skill.category,
      difficulty: skill.difficulty,
      visibility: 'public',
      publicationStatus: 'published',
      authorId: skill.authorId,
      contentVersion: skill.contentVersion,
      schemaVersion: skill.schemaVersion,
      updatedAt: skill.updatedAt,
      createdAt: skill.createdAt,
    };
  }

  async listPublicVersions(id: string): Promise<PublicSkillVersionSummary[] | null> {
    const skill = await this.getPublicById(id);
    if (!skill) return null;
    return this.versions.get(id) ?? [];
  }

  async getById(id: string): Promise<Skill | null> {
    return this.skills.get(id) ?? null;
  }

  async create(skill: Skill): Promise<Skill> {
    this.skills.set(skill.id, skill);
    return skill;
  }

  async update(id: string, patch: Partial<Skill>): Promise<Skill | null> {
    const existing = this.skills.get(id);
    if (!existing) return null;
    const next = { ...existing, ...patch, id: existing.id };
    this.skills.set(id, next);
    return next;
  }

  seedVersion(summary: PublicSkillVersionSummary): void {
    const list = this.versions.get(summary.skillId) ?? [];
    list.push(summary);
    this.versions.set(summary.skillId, list);
  }

  clear(): void {
    this.skills.clear();
    this.versions.clear();
  }
}

const FIRESTORE_READ_TIMEOUT_MS = 2500;

async function withReadTimeout<T>(promise: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Firestore read timed out')),
          FIRESTORE_READ_TIMEOUT_MS,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Public-only Firestore reads via Admin SDK.
 * Admin bypasses security rules — every path must re-enforce public+published filters.
 * Writes remain client-side (Firestore security rules); HTTP mutations stay 501.
 */
export class FirestoreSkillRepository implements SkillRepository {
  async listPublic(params: ListPublicSkillsParams): Promise<ListPublicSkillsResult> {
    if (!isFirebaseAdminReady()) {
      return {
        items: [],
        nextCursor: null,
        persistenceAvailable: false,
        source: 'unavailable',
      };
    }

    try {
      const db = getFirestoreOrThrow();
      let query = db
        .collection('skills')
        .where('visibility', '==', 'public')
        .where('publicationStatus', '==', 'published')
        .orderBy('id')
        .limit(params.limit);

      if (params.cursor) {
        query = query.startAfter(params.cursor);
      }

      const snap = await withReadTimeout(query.get());
      const items: PublicSkillSummary[] = [];
      for (const docSnap of snap.docs) {
        const summary = toPublicSummary(docSnap.id, docSnap.data() as Record<string, unknown>);
        if (summary) items.push(summary);
      }
      const last = snap.docs[snap.docs.length - 1];
      return {
        items,
        nextCursor: snap.size === params.limit && last ? last.id : null,
        persistenceAvailable: true,
        source: 'firestore',
      };
    } catch {
      return {
        items: [],
        nextCursor: null,
        persistenceAvailable: false,
        source: 'unavailable',
      };
    }
  }

  async getPublicById(id: string): Promise<PublicSkillSummary | null> {
    if (!isFirebaseAdminReady()) return null;
    try {
      const db = getFirestoreOrThrow();
      const snap = await withReadTimeout(db.collection('skills').doc(id).get());
      if (!snap.exists) return null;
      return toPublicSummary(snap.id, (snap.data() ?? {}) as Record<string, unknown>);
    } catch {
      return null;
    }
  }

  async listPublicVersions(id: string): Promise<PublicSkillVersionSummary[] | null> {
    const skill = await this.getPublicById(id);
    if (!skill) return null;
    if (!isFirebaseAdminReady()) return [];

    try {
      const db = getFirestoreOrThrow();
      const snap = await withReadTimeout(
        db.collection('skills').doc(id).collection('versions').orderBy('contentVersion').get(),
      );
      const versions: PublicSkillVersionSummary[] = [];
      for (const docSnap of snap.docs) {
        const data = docSnap.data();
        if (data.immutable !== true) continue;
        if (typeof data.authorId !== 'string') continue;
        const contentVersion = Number(data.contentVersion);
        if (!Number.isInteger(contentVersion) || contentVersion < 1) continue;
        versions.push({
          versionId: typeof data.versionId === 'string' ? data.versionId : docSnap.id,
          skillId: id,
          contentVersion,
          authorId: data.authorId,
          immutable: true,
          createdAt: typeof data.createdAt === 'string' ? data.createdAt : undefined,
        });
      }
      return versions;
    } catch {
      return [];
    }
  }

  async getById(_id: string): Promise<Skill | null> {
    throw new Error('Privileged getById is not exposed via HTTP; use getPublicById');
  }

  async create(_skill: Skill): Promise<Skill> {
    throw new Error('HTTP skill writes are retired; use frontend Firestore client publication');
  }

  async update(_id: string, _patch: Partial<Skill>): Promise<Skill | null> {
    throw new Error('HTTP skill writes are retired; use frontend Firestore client publication');
  }
}

let activeRepository: SkillRepository | null = null;

export function getSkillRepository(): SkillRepository {
  if (activeRepository) return activeRepository;
  activeRepository = new FirestoreSkillRepository();
  return activeRepository;
}

/** Test hook — inject InMemorySkillRepository. */
export function setSkillRepositoryForTests(repo: SkillRepository | null): void {
  activeRepository = repo;
}
