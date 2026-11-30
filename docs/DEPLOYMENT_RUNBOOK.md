# Deployment runbook — TOT

Canonical operational notes. See also `docs/submission/DEPLOYMENT.md` and `docs/HUMAN_HANDOFF.md`.

## Live production

| Item | Value |
| --- | --- |
| URL | https://tot-ai-44de9.web.app |
| Project | `tot-ai-44de9` |
| Hosting | Classic Firebase Hosting → `frontend/dist` |
| Plan | Spark |
| Last verified Hosting deploy | 2026-11-30 (`firebase deploy --only hosting`) |

## Prerequisites

- Firebase CLI authenticated to `tot-ai-44de9`
- Explicit human authorization for Hosting and/or Firestore rules
- No secrets in git (`git status` clean of `.env.local`, service accounts, debug tokens)

## Build

```bat
cd frontend
npm ci
npm run lint
npm run typecheck
npm test -- --run
npm run build

cd ..\backend
npm ci
npm run lint
npm run typecheck
npm test -- --run
npm run build
```

## Rules verification (required before rules deploy)

```bat
firebase emulators:exec --only firestore "npm --prefix firebase test"
```

## Authorized Hosting deploy

```bat
firebase deploy --only hosting --project tot-ai-44de9
```

Smoke: open https://tot-ai-44de9.web.app → Try TOT → Diagnostics A/B/C.

## Authorized Firestore rules deploy

```bat
firebase deploy --only firestore:rules
```

Then smoke publish from Master Studio (signed-in) and Community Library list.

## Rollback notes

Hosting: redeploy previous `frontend/dist` artifact or prior git tag build.  
Rules: keep prior `firebase/firestore.rules` revision in git and redeploy.

## App Check

- **Production:** reCAPTCHA Enterprise only. Never enable debug provider on Hosting.
- **Localhost DEV:** register console debug token in Console if cloud AI tests fail with 403. Never commit the token.
- Rotate any previously exposed debug token before public demos (`docs/APPCHECK_DEBUG_TOKENS.md`).
- Do not disable App Check or replay protection.

## Backend

Fastify is optional. Production Hosting builds strip localhost `VITE_API_BASE_URL`. Do not deploy Fastify to paid infrastructure without authorization.
