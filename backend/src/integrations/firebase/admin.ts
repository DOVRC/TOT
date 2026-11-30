import { existsSync } from 'node:fs';
import { applicationDefault, cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getAppCheck } from 'firebase-admin/app-check';
import { getFirestore } from 'firebase-admin/firestore';
import { getEnv, hasFirebaseCredentials } from '../../config/env.js';
import { createLogger } from '../../utils/logger.js';

const logger = createLogger('firebase-admin');

export type FirebaseAdminState =
  | { status: 'not_configured' }
  | { status: 'ready'; app: App }
  | { status: 'error'; message: string };

let state: FirebaseAdminState = { status: 'not_configured' };

export function getFirebaseAdminState(): FirebaseAdminState {
  return state;
}

export function initializeFirebaseAdmin(): FirebaseAdminState {
  if (state.status === 'ready') {
    return state;
  }

  const env = getEnv();
  if (!env.FIREBASE_PROJECT_ID) {
    state = { status: 'not_configured' };
    logger.warn('Firebase Admin not configured: FIREBASE_PROJECT_ID is empty');
    return state;
  }

  try {
    if (getApps().length > 0) {
      state = { status: 'ready', app: getApps()[0]! };
      return state;
    }

    const credentialPath = env.GOOGLE_APPLICATION_CREDENTIALS;
    const app = initializeApp({
      projectId: env.FIREBASE_PROJECT_ID,
      credential:
        credentialPath && existsSync(credentialPath) ? cert(credentialPath) : applicationDefault(),
    });

    state = { status: 'ready', app };
    logger.info({ projectId: env.FIREBASE_PROJECT_ID }, 'Firebase Admin initialized');
    return state;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown Firebase Admin error';
    state = { status: 'error', message };
    logger.warn({ err: message }, 'Firebase Admin initialization failed');
    return state;
  }
}

export function isFirebaseAdminReady(): boolean {
  return initializeFirebaseAdmin().status === 'ready';
}

export function getAuthOrThrow() {
  const current = initializeFirebaseAdmin();
  if (current.status !== 'ready') {
    throw new Error('Firebase Auth Admin is not available');
  }
  return getAuth(current.app);
}

export function getAppCheckOrThrow() {
  const current = initializeFirebaseAdmin();
  if (current.status !== 'ready') {
    throw new Error('Firebase App Check Admin is not available');
  }
  return getAppCheck(current.app);
}

export function getFirestoreOrThrow() {
  const current = initializeFirebaseAdmin();
  if (current.status !== 'ready') {
    throw new Error('Firestore Admin is not available');
  }
  return getFirestore(current.app);
}

export function describeFirebaseReadiness() {
  const env = getEnv();
  if (!env.FIREBASE_PROJECT_ID) {
    return 'not_configured' as const;
  }

  const current = initializeFirebaseAdmin();
  if (current.status === 'ready') {
    return 'ok' as const;
  }

  if (!hasFirebaseCredentials(env)) {
    return 'not_configured' as const;
  }

  return 'unavailable' as const;
}
