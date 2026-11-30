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

  it('returns 501 for unfinished public skill list without fabricating data', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/skills',
    });
    expect(response.statusCode).toBe(501);
    expect(response.json().error?.code || response.json().code).toBeTruthy();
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
