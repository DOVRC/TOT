import { beforeEach, describe, expect, it } from 'vitest';
import { origamiCraneFixture } from '../../src/domain/fixtures/origami-crane';
import {
  clearLocalProductData,
  listDownloadedSkills,
  totDb,
  upsertDownloadedSkill,
} from '../../src/services/persistence/db';

describe('IndexedDB persistence', () => {
  beforeEach(async () => {
    await clearLocalProductData();
  });

  it('stores downloaded skills and preserves them across reads', async () => {
    await upsertDownloadedSkill(origamiCraneFixture, true);
    const skills = await listDownloadedSkills();
    expect(skills).toHaveLength(1);
    expect(skills[0]?.id).toBe(origamiCraneFixture.id);
    expect(skills[0]?.fixture).toBe(true);
    const manifests = await totDb.downloadManifests.toArray();
    expect(manifests[0]?.offlineReady).toBe(true);
  });
});
