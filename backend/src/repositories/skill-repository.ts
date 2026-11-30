import type { Skill } from '../domain/skill.js';

export interface SkillRepository {
  listPublic(): Promise<Skill[]>;
  getById(id: string): Promise<Skill | null>;
  create(skill: Skill): Promise<Skill>;
  update(id: string, patch: Partial<Skill>): Promise<Skill | null>;
}

/**
 * In-memory adapter for isolated automated tests only.
 * Production persistence must use FirestoreSkillRepository.
 */
export class InMemorySkillRepository implements SkillRepository {
  private readonly skills = new Map<string, Skill>();

  async listPublic(): Promise<Skill[]> {
    return [...this.skills.values()].filter(
      (skill) => skill.visibility === 'public' && skill.publicationStatus === 'published',
    );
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
    if (!existing) {
      return null;
    }
    const next = { ...existing, ...patch, id: existing.id };
    this.skills.set(id, next);
    return next;
  }

  clear(): void {
    this.skills.clear();
  }
}

export class FirestoreSkillRepository implements SkillRepository {
  async listPublic(): Promise<Skill[]> {
    throw new Error('FirestoreSkillRepository is not wired for production yet');
  }

  async getById(_id: string): Promise<Skill | null> {
    throw new Error('FirestoreSkillRepository is not wired for production yet');
  }

  async create(_skill: Skill): Promise<Skill> {
    throw new Error('FirestoreSkillRepository is not wired for production yet');
  }

  async update(_id: string, _patch: Partial<Skill>): Promise<Skill | null> {
    throw new Error('FirestoreSkillRepository is not wired for production yet');
  }
}
