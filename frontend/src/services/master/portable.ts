import {
  portableSkillManifestSchema,
  skillSchema,
  type PortableSkillManifest,
  type Skill,
} from '../../domain/schemas';
import {
  computeSkillIntegrity,
  verifySkillIntegrity,
  type SkillIntegrity,
} from '../../domain/skill-integrity';
import { validateSkillCard } from '../../domain/skill-validation';
import { upsertDownloadedSkill } from '../persistence/db';

export const MAX_PORTABLE_JSON_BYTES = 2 * 1024 * 1024;

export interface PortableSkillPackage {
  manifest: PortableSkillManifest;
  skill: Skill;
  /** Optional content integrity record (SHA-256). Not a digital signature. */
  integrity?: SkillIntegrity;
  sharedAssets?: Record<string, never>;
}

export async function buildPortablePackage(skill: Skill): Promise<PortableSkillPackage> {
  if (skill.publicationStatus === 'draft' && !skill.humanApprovedAt) {
    throw new Error('Only human-approved Skill Cards may be exported.');
  }

  const validation = validateSkillCard(skill);
  if (!validation.ok) {
    throw new Error(
      `Skill Card failed structural validation: ${validation.hardFailures.map((f) => f.detail).join(' | ')}`,
    );
  }

  const manifest = portableSkillManifestSchema.parse({
    format: 'tot-portable-skill',
    formatVersion: 1,
    skillId: skill.id,
    schemaVersion: skill.schemaVersion,
    contentVersion: skill.contentVersion,
    exportedAt: new Date().toISOString(),
    includesSharedAssets: false,
    assetKeys: [],
  });

  // Strip any local asset keys from export by default (private photos stay local).
  const exportSkill = skillSchema.parse({
    ...skill,
    remotePublished: false,
    steps: skill.steps.map((step) => ({
      ...step,
      correctExamples: step.correctExamples.map((ex) => ({
        ...ex,
        localAssetKey: undefined,
      })),
      incorrectExamples: step.incorrectExamples.map((ex) => ({
        ...ex,
        localAssetKey: undefined,
      })),
    })),
  });

  const integrity = await computeSkillIntegrity(exportSkill);

  return { manifest, skill: exportSkill, integrity };
}

export function serializePortablePackage(pkg: PortableSkillPackage): string {
  const json = JSON.stringify(pkg);
  if (new TextEncoder().encode(json).byteLength > MAX_PORTABLE_JSON_BYTES) {
    throw new Error('Portable package exceeds 2 MB limit.');
  }
  return json;
}

export async function parsePortablePackage(raw: string): Promise<PortableSkillPackage> {
  if (new TextEncoder().encode(raw).byteLength > MAX_PORTABLE_JSON_BYTES) {
    throw new Error('Imported file exceeds 2 MB limit.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Invalid portable skill JSON.');
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid portable skill package.');
  }
  const obj = parsed as { manifest?: unknown; skill?: unknown; integrity?: SkillIntegrity };
  const manifest = portableSkillManifestSchema.parse(obj.manifest);
  const skill = skillSchema.parse(obj.skill);
  if (manifest.skillId !== skill.id) {
    throw new Error('Manifest skillId does not match skill.id');
  }
  if (manifest.contentVersion !== skill.contentVersion) {
    throw new Error('Manifest contentVersion does not match skill.contentVersion');
  }

  const validation = validateSkillCard(skill);
  if (!validation.ok) {
    throw new Error(
      `Imported Skill Card failed structural validation: ${validation.hardFailures.map((f) => f.detail).join(' | ')}`,
    );
  }

  if (obj.integrity) {
    const verified = await verifySkillIntegrity(skill, obj.integrity);
    if (!verified.ok) {
      throw new Error(verified.reason ?? 'Imported Skill Card failed integrity verification.');
    }
    return { manifest, skill, integrity: obj.integrity };
  }

  // Older packages without integrity remain importable (compatibility path).
  return { manifest, skill };
}

export async function importPortablePackage(raw: string): Promise<Skill> {
  const pkg = await parsePortablePackage(raw);
  await upsertDownloadedSkill(
    {
      ...pkg.skill,
      remotePublished: false,
      updatedAt: new Date().toISOString(),
    },
    false,
    true,
  );
  return pkg.skill;
}

export function downloadPortableFile(pkg: PortableSkillPackage): void {
  const blob = new Blob([serializePortablePackage(pkg)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${pkg.skill.id}.tot-skill.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}
