# App Check Debug Tokens (Development Only)

Firebase AI Logic enforces App Check. On `localhost` / `127.0.0.1`, production reCAPTCHA attestation is not valid, so TOT enables the **App Check debug provider** only in development.

## How TOT enables the debug provider

1. `frontend/index.html` sets `self.FIREBASE_APPCHECK_DEBUG_TOKEN = true` only when the hostname is `localhost` or `127.0.0.1`, **before** the app bundle loads.
2. `frontend/src/services/firebase/app.ts` also sets the same flag in `import.meta.env.DEV` before `initializeAppCheck`.
3. App Check is initialized with `ReCaptchaEnterpriseProvider` using `VITE_FIREBASE_APPCHECK_SITE_KEY`.
4. Firebase AI Logic is initialized **after** App Check.

Never assign a concrete debug token string in source code, environment templates committed to Git, or production builds.

## Obtain and register a browser-generated debug token

1. Run the frontend locally (`npm run dev` or `start.bat`).
2. Open `http://127.0.0.1:5173/diagnostics` in Google Chrome.
3. Open DevTools → **Console**.
4. Look for a message similar to: `AppCheck debug token: "<token>"`.
5. In Firebase Console → **App Check** → your web app (**TOT Web**) → overflow menu → **Manage debug tokens**.
6. Register the token for this developer machine/browser.
7. Reload the app and re-run Diagnostics tests.

## Revoke and replace an exposed debug token

If a debug token was shared in chat, screenshots, logs, or any repository-adjacent location:

1. Open Firebase Console → **App Check** → **TOT Web** → **Manage debug tokens**.
2. **Delete / revoke** the exposed token immediately.
3. Clear site data for `http://127.0.0.1:5173` (or `localhost`) in Chrome so the browser requests a fresh debug token, **or** reload after revoke and capture the new console token.
4. Register the **new** token only in Firebase Console.
5. Confirm Diagnostics cloud inference works again.
6. Do **not** commit the replacement token.

Treat every debug token as a credential that can access protected backend resources from unverified devices.

## Production rules

- Production Hosting builds must **not** enable `FIREBASE_APPCHECK_DEBUG_TOKEN`.
- Production attestation uses reCAPTCHA Enterprise only.
- Do not add `localhost` to reCAPTCHA allowed domains as a shortcut for local debugging.
