import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/app.js';

describe('security boundaries', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects protected create without auth and app check', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/skills',
      payload: { title: 'Should fail' },
    });
    expect([401, 503]).toContain(response.statusCode);
    expect(response.json().error).toBeDefined();
  });

  it('rejects protected create with only bearer token header shape', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/skills',
      headers: {
        authorization: 'Bearer not-a-real-token',
      },
      payload: { title: 'Should fail' },
    });
    expect([401, 503]).toContain(response.statusCode);
  });

  it('rejects protected patch and publish without credentials', async () => {
    const patch = await app.inject({
      method: 'PATCH',
      url: '/api/v1/skills/skill-1',
      payload: { title: 'Nope' },
    });
    const publish = await app.inject({
      method: 'POST',
      url: '/api/v1/skills/skill-1/publish',
      payload: {},
    });
    expect([401, 503]).toContain(patch.statusCode);
    expect([401, 503]).toContain(publish.statusCode);
  });

  it('returns public skill list or explicit 503 when Admin catalog unavailable', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/skills',
    });
    // 200 = real catalog read; 503 = unavailable (never pretend empty catalog on failure)
    expect([200, 503]).toContain(response.statusCode);
    const body = response.json();
    if (response.statusCode === 200) {
      expect(Array.isArray(body.items)).toBe(true);
      expect(body.meta?.authoritativeWritePath).toBe('frontend_firestore_client');
    } else {
      expect(body.error?.code).toBe('SERVICE_UNAVAILABLE');
      expect(body.error?.details?.source).toBe('unavailable');
    }
  }, 10_000);

  it('returns 404 for unknown public skill id without leaking drafts', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/skills/does-not-exist-tot',
    });
    expect(response.statusCode).toBe(404);
  }, 10_000);

  it('validates shareable skill structures and rejects private keys', async () => {
    const okish = await app.inject({
      method: 'POST',
      url: '/api/v1/skills/validate',
      payload: {
        skill: {
          id: 'skill-demo',
          schemaVersion: 1,
          contentVersion: 1,
          title: 'Demo',
          description: 'A demo skill',
          category: 'general',
          difficulty: 'beginner',
          estimatedDurationMinutes: 10,
          materials: [],
          prerequisites: [],
          authorId: 'author-1',
          visibility: 'public',
          publicationStatus: 'draft',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
          steps: [
            {
              id: 'step-1',
              order: 0,
              title: 'Step',
              instructions: 'Do the thing',
              correctExamples: [],
              incorrectExamples: [],
              acceptanceCriteria: [
                {
                  id: 'c1',
                  description: 'Visible landmark present',
                  observableEvidence: 'Landmark X is visible',
                  expertApproved: true,
                  sourceObservationIds: ['obs-1'],
                },
              ],
              commonMistakes: [],
              progressiveHints: [],
            },
          ],
        },
      },
    });
    expect(okish.statusCode).toBe(200);
    expect(okish.json().ok).toBe(true);

    const blocked = await app.inject({
      method: 'POST',
      url: '/api/v1/skills/validate',
      payload: {
        skill: {
          id: 'skill-private',
          schemaVersion: 1,
          contentVersion: 1,
          title: 'Private',
          description: 'Should fail',
          category: 'general',
          difficulty: 'beginner',
          estimatedDurationMinutes: 10,
          authorId: 'author-1',
          visibility: 'public',
          publicationStatus: 'draft',
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
          localAssetKey: 'secret',
          steps: [],
        },
      },
    });
    expect(blocked.statusCode).toBe(200);
    expect(blocked.json().ok).toBe(false);
    expect(blocked.json().overall).toBe('FAIL');
  });

  it('rejects binary image payloads on validate', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/skills/validate',
      payload: {
        skill: {
          id: 'x',
          imageBase64: 'aaaa',
        },
      },
    });
    expect(response.statusCode).toBe(400);
  });

  it('applies CORS allowlist headers for configured frontend origin', async () => {
    const response = await app.inject({
      method: 'OPTIONS',
      url: '/api/v1/status',
      headers: {
        origin: 'http://localhost:5173',
        'access-control-request-method': 'GET',
      },
    });
    expect(response.statusCode).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });
});
