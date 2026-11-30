import { z } from 'zod';

const firebaseEnvSchema = z.object({
  apiKey: z.string().optional().default(''),
  authDomain: z.string().optional().default(''),
  projectId: z.string().optional().default(''),
  appId: z.string().optional().default(''),
  messagingSenderId: z.string().optional().default(''),
  storageBucket: z.string().optional().default(''),
  appCheckSiteKey: z.string().optional().default(''),
  cloudModel: z.string().default('gemini-3.5-flash-lite'),
  appName: z.string().default('TOT'),
  // Empty string is valid for Hosting builds — Fastify is optional and never required.
  apiBaseUrl: z.string().default(''),
});

export type FirebasePublicConfig = z.infer<typeof firebaseEnvSchema>;

function resolveApiBaseUrl(): string {
  const fromEnv = (import.meta.env.VITE_API_BASE_URL ?? '').trim();
  if (import.meta.env.PROD) {
    // Hosting builds must never ship a localhost Fastify dependency, even when
    // developers keep VITE_API_BASE_URL=http://localhost:8000 in .env.local.
    if (!fromEnv || /localhost|127\.0\.0\.1/i.test(fromEnv)) {
      return '';
    }
    return fromEnv;
  }
  return fromEnv || 'http://localhost:8000';
}

export function readPublicConfig(): FirebasePublicConfig {
  return firebaseEnvSchema.parse({
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    appCheckSiteKey: import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY,
    cloudModel: import.meta.env.VITE_FIREBASE_CLOUD_MODEL || 'gemini-3.5-flash-lite',
    appName: import.meta.env.VITE_APP_NAME || 'TOT',
    apiBaseUrl: resolveApiBaseUrl(),
  });
}

export function isFirebaseConfigured(config: FirebasePublicConfig = readPublicConfig()): boolean {
  return Boolean(config.apiKey && config.projectId && config.appId && config.authDomain);
}
