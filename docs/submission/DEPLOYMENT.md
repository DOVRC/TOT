# Deployment notes — TOT

**Do not deploy without explicit human authorization.** Billing must stay on Spark unless authorized.

## Current cloud footprint

| Resource | ID / URL | Notes |
| --- | --- | --- |
| Firebase project | `tot-ai-44de9` | TOT AI |
| Hosting | https://tot-ai-44de9.web.app | Serves `frontend/dist` per `firebase.json` |
| App Check | reCAPTCHA Enterprise + debug | Localhost cloud AI may 403 until debug token registered |
| Auth | Optional Google | Enable provider in Console if sign-in required |
| Firestore | Rules in `firebase/firestore.rules` | Emulator-tested; **not** auto-deployed from overnight work |

## Frontend Hosting (authorized only)

```bat
cd frontend
npm run build
cd ..
firebase deploy --only hosting
```

Requires Firebase CLI login and project access. Never commit `.env.local`.

## Firestore rules (authorized only)

```bat
firebase deploy --only firestore:rules
```

Validate first:

```bat
firebase emulators:exec --only firestore "npm --prefix firebase test"
```

## Backend

Optional for demos. Skill HTTP routes remain **501**; authoritative publish path is the Firestore client.

```bat
cd backend
npm run build
npm run start
```

Configure Admin credentials via environment — never commit service-account JSON.

## Post-deploy smoke

1. Open Hosting URL → Try TOT.
2. Diagnostics cloud test (may still need App Check).
3. Sign-in + publish only after rules deploy.
