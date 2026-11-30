import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/app.js';

describe('health and status endpoints', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns live health', async () => {
    const response = await app.inject({ method: 'GET', url: '/health/live' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      status: 'ok',
      service: 'tot-backend',
    });
  });

  it('returns readiness diagnostics without crashing when Firebase is missing', async () => {
    const response = await app.inject({ method: 'GET', url: '/health/ready' });
    expect([200, 503]).toContain(response.statusCode);
    const body = response.json();
    expect(body.service).toBe('tot-backend');
    expect(body.checks).toBeDefined();
  });

  it('returns API status', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/v1/status' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      service: 'tot-backend',
      apiVersion: 'v1',
      skillEndpoints: 'pending',
    });
  });

  it('returns 501 for unfinished skill list endpoint', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/v1/skills' });
    expect(response.statusCode).toBe(501);
    expect(response.json().error.code).toBe('NOT_IMPLEMENTED');
  });
});
