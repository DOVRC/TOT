# Deployment runbook — TOT

Canonical operational notes. **No unauthorized deploy.** See also `docs/submission/DEPLOYMENT.md` and the 12-step `docs/HUMAN_HANDOFF.md`.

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
firebase deploy --only hosting
```

Smoke: open https://tot-ai-44de9.web.app → Try TOT.

## Authorized Firestore rules deploy

```bat
firebase deploy --only firestore:rules
```

Then smoke publish from Master Studio (signed-in) and Community Library list.

## Rollback notes

Hosting: redeploy previous `frontend/dist` artifact or prior git tag build.  
Rules: keep prior `firebase/firestore.rules` revision in git and redeploy.

## App Check

Register localhost debug token in Console if cloud AI tests fail with 403. Never commit the token.  
Production builds must not enable `FIREBASE_APPCHECK_DEBUG_TOKEN` (gated by `import.meta.env.DEV` + localhost).  
Rotate any previously exposed debug token before public demos.
