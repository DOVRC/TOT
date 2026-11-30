import { z } from 'zod';

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    requestId: z.string().optional(),
    details: z.unknown().optional(),
  }),
});

export const healthLiveSchema = z.object({
  status: z.literal('ok'),
  service: z.literal('tot-backend'),
  timestamp: z.string(),
});

export const healthReadySchema = z.object({
  status: z.enum(['ready', 'degraded', 'not_ready']),
  service: z.literal('tot-backend'),
  checks: z.object({
    configuration: z.enum(['ok', 'missing']),
    firebaseAdmin: z.enum(['ok', 'unavailable', 'not_configured']),
    persistence: z.enum(['ok', 'unavailable', 'not_configured']),
  }),
  timestamp: z.string(),
});

export const statusSchema = z.object({
  service: z.literal('tot-backend'),
  version: z.string(),
  apiVersion: z.literal('v1'),
  environment: z.string(),
  firebaseConfigured: z.boolean(),
  persistenceMode: z.enum(['firestore', 'unconfigured']),
  skillEndpoints: z.enum(['pending', 'validate_and_public_reads']),
  timestamp: z.string(),
});

export type ApiErrorBody = z.infer<typeof apiErrorSchema>;
export type HealthLive = z.infer<typeof healthLiveSchema>;
export type HealthReady = z.infer<typeof healthReadySchema>;
export type StatusResponse = z.infer<typeof statusSchema>;
