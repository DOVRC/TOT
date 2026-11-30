import { getEnv } from '../config/env.js';
import { describeFirebaseReadiness } from '../integrations/firebase/admin.js';
import type { HealthLive, HealthReady, StatusResponse } from '../schemas/api.js';

const SERVICE_VERSION = '0.1.0';

export function getLiveHealth(): HealthLive {
  return {
    status: 'ok',
    service: 'tot-backend',
    timestamp: new Date().toISOString(),
  };
}

export function getReadyHealth(): HealthReady {
  const env = getEnv();
  const configuration = env.FIREBASE_PROJECT_ID ? 'ok' : 'missing';
  const firebaseAdmin = describeFirebaseReadiness();
  const persistence =
    firebaseAdmin === 'ok'
      ? 'ok'
      : firebaseAdmin === 'not_configured'
        ? 'not_configured'
        : 'unavailable';

  let status: HealthReady['status'] = 'ready';
  if (configuration === 'missing' || firebaseAdmin === 'not_configured') {
    status = 'degraded';
  }
  if (firebaseAdmin === 'unavailable' || persistence === 'unavailable') {
    status = 'not_ready';
  }

  // Health/readiness remain truthful while allowing local development without Firebase.
  if (env.NODE_ENV !== 'production' && configuration === 'missing') {
    status = 'degraded';
  }

  return {
    status,
    service: 'tot-backend',
    checks: {
      configuration,
      firebaseAdmin,
      persistence,
    },
    timestamp: new Date().toISOString(),
  };
}

export function getStatus(): StatusResponse {
  const env = getEnv();
  const firebaseAdmin = describeFirebaseReadiness();

  return {
    service: 'tot-backend',
    version: SERVICE_VERSION,
    apiVersion: 'v1',
    environment: env.NODE_ENV,
    firebaseConfigured: firebaseAdmin === 'ok',
    persistenceMode: firebaseAdmin === 'ok' ? 'firestore' : 'unconfigured',
    skillEndpoints: 'validate_and_public_reads',
    timestamp: new Date().toISOString(),
  };
}
