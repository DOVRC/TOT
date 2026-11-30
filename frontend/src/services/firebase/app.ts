import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider, type AppCheck } from 'firebase/app-check';
import { getAuth, type Auth } from 'firebase/auth';
import { getAI, GoogleAIBackend, type AI } from 'firebase/ai';
import { isFirebaseConfigured, readPublicConfig, type FirebasePublicConfig } from './config';

export type FirebaseRuntime =
  | { status: 'not_configured'; config: FirebasePublicConfig }
  | {
      status: 'ready';
      config: FirebasePublicConfig;
      app: FirebaseApp;
      auth: Auth;
      ai: AI;
      appCheck: AppCheck | null;
    }
  | { status: 'error'; config: FirebasePublicConfig; message: string };

let runtime: FirebaseRuntime | null = null;

/**
 * Development-only App Check debug activation.
 * Must run BEFORE initializeAppCheck / getAI.
 * Setting `true` makes the SDK emit a debug token in the browser console once.
 * Never assign a concrete token string in source control.
 */
function enableAppCheckDebugProviderInDevelopment(): void {
  if (!import.meta.env.DEV || import.meta.env.MODE === 'test') {
    return;
  }
  if (typeof globalThis === 'undefined') {
    return;
  }

  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  const isLocalHost = host === 'localhost' || host === '127.0.0.1';
  if (!isLocalHost) {
    return;
  }

  // Official debug-provider activation for local development.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scope = globalThis as any;
  if (scope.FIREBASE_APPCHECK_DEBUG_TOKEN === undefined) {
    scope.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
}

export function getFirebaseRuntime(): FirebaseRuntime {
  if (runtime) {
    return runtime;
  }

  const config = readPublicConfig();
  if (!isFirebaseConfigured(config)) {
    runtime = { status: 'not_configured', config };
    return runtime;
  }

  try {
    const app =
      getApps().length > 0
        ? getApps()[0]!
        : initializeApp({
            apiKey: config.apiKey,
            authDomain: config.authDomain,
            projectId: config.projectId,
            appId: config.appId,
            messagingSenderId: config.messagingSenderId || undefined,
            storageBucket: config.storageBucket || undefined,
          });

    // App Check must be initialized before Firebase AI Logic when enforcement is on.
    enableAppCheckDebugProviderInDevelopment();

    let appCheck: AppCheck | null = null;
    if (config.appCheckSiteKey) {
      appCheck = initializeAppCheck(app, {
        provider: new ReCaptchaEnterpriseProvider(config.appCheckSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
    }

    const auth = getAuth(app);
    // Limited-use App Check tokens are appropriate for Firebase AI Logic requests.
    const ai = getAI(app, {
      backend: new GoogleAIBackend(),
      useLimitedUseAppCheckTokens: true,
    });

    runtime = { status: 'ready', config, app, auth, ai, appCheck };
    return runtime;
  } catch (error) {
    runtime = {
      status: 'error',
      config,
      message: error instanceof Error ? error.message : 'Firebase initialization failed',
    };
    return runtime;
  }
}

export function resetFirebaseRuntime(): void {
  runtime = null;
}
