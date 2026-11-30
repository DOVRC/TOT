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
      skillEndpoints: 'validate_and_public_reads',
    });
  });

  it('returns bounded public skill list or explicit 503 when unavailable', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/v1/skills' });
    expect([200, 503]).toContain(response.statusCode);
    if (response.statusCode === 200) {
      const body = response.json();
      expect(Array.isArray(body.items)).toBe(true);
      expect(body.meta?.authoritativeWritePath).toBe('frontend_firestore_client');
    } else {
      expect(response.json().error?.code).toBe('SERVICE_UNAVAILABLE');
    }
  }, 10_000);
});
