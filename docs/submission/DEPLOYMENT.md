# Deployment notes — TOT

**Billing must stay on Spark unless authorized.**

## Live cloud footprint

| Resource | ID / URL | Notes |
| --- | --- | --- |
| Firebase project | `tot-ai-44de9` | TOT AI |
| Hosting | https://tot-ai-44de9.web.app | Classic Hosting serves `frontend/dist` |
| App Check | reCAPTCHA Enterprise (prod) + localhost debug (DEV only) | Do not disable |
| Auth | Google | Enabled; Hosting domain authorized |
| Firestore | Rules in `firebase/firestore.rules` | Deployed; emulator-tested |

## Frontend Hosting

```bat
cd frontend
npm run build
cd ..
firebase deploy --only hosting --project tot-ai-44de9
```

Requires Firebase CLI login and project access. Never commit `.env.local`.

## Firestore rules

```bat
firebase deploy --only firestore:rules
```

Validate first:

```bat
firebase emulators:exec --only firestore "npm --prefix firebase test"
```

## Backend

Optional for demos. Skill HTTP routes remain **501**; authoritative publish path is the Firestore client. Do not deploy Fastify to a paid host without authorization.

## Post-deploy smoke

1. Open https://tot-ai-44de9.web.app → Try TOT.
2. Diagnostics Test A → real `IN_CLOUD`.
3. Diagnostics B/C when Nano available → real `ON_DEVICE` / actual source.
4. Sign-in + optional Community publish after rules deploy.
