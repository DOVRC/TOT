# Deployment

Do not deploy or provision external resources without explicit authorization.

## Firebase project

| Field | Value |
| --- | --- |
| Project ID | `tot-ai-44de9` |
| Hosting URL | https://tot-ai-44de9.web.app |
| Billing | Spark (free) — do not upgrade unless authorized |
| CLI default | `.firebaserc` → `tot-ai-44de9` |

## Frontend (Firebase Hosting)

1. Build independently:

```bat
cd frontend
npm run build
```

2. Confirm `frontend/dist` exists.

3. When authorized, deploy Hosting only:

```bat
firebase deploy --only hosting --project tot-ai-44de9
```

Hosting configuration (`firebase.json`):

- `public`: `frontend/dist`
- SPA rewrite: `**` → `/index.html` (React Router)
- Backend is **not** proxied through Hosting
- Ignore patterns exclude env/credential files from upload candidates

Public client config may appear in the built JS bundle via `VITE_*` values. Never place private keys, service accounts, or App Check debug tokens in `VITE_*` variables.

## Firestore rules

When authorized:

```bat
firebase deploy --only firestore:rules,firestore:indexes --project tot-ai-44de9
```

Rules file: `firebase/firestore.rules`  
Indexes file: `firebase/firestore.indexes.json`

Current policy: default deny; public published skills are readable; client writes are denied. Privileged writes go through the verified backend Admin SDK.

## Backend (independent)

- Build: `cd backend && npm run build`
- Container: `backend/Dockerfile` (non-root, production deps, healthcheck)
- Provider-agnostic Node.js/container hosting
- Cloud Run is a future option only after verifying billing prerequisites; **not required** on Spark and not provisioned here

## Release independence

- Frontend Hosting release does not require a backend deploy.
- Backend release does not require a frontend rebuild for health/status changes.
- Contract-breaking API changes require coordinated versioning via `contracts/openapi.yaml`.

## Local development vs CLI auth

- `setup.bat` / `start.bat` work without Firebase CLI login.
- Firebase CLI auth is required only for CLI project operations and future deploys.
