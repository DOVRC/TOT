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
