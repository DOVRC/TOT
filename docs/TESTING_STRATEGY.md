# Testing Strategy

## Separation

Frontend and backend each own lint, typecheck, unit/integration tests, and build verification.

## Frontend focus

- App shell renders without Firebase credentials
- App shell renders without backend
- Privacy policy rejects private cloud fallback
- Structured output validation / malformed JSON handling
- IndexedDB persistence (skills, drafts, consent)
- Master Studio draft autosave, step ordering, example validation
- Consent fingerprinting and invalidation
- Skill Card synthesis validation (mocked adapter)
- Portable export/import validation
- API timeout and offline mapping
- Diagnostics UI presence (e2e smoke)
- Apprentice criterion assessment routing / Zod statuses / private blob neverSync
- Corrective learning: attempt comparison, progressive hints, manual practice (UNKNOWN source)
- App Check 403 user-facing sanitization (no token leakage)

Mocked unit tests are **not** proof of Gemini Nano or live Firebase behavior.

Optional local probes (Chrome CDP `:9333`):

- `frontend/scripts/apprentice-runtime-probe.mjs` — quick ON_DEVICE smoke on labeled fixtures.
- `frontend/scripts/apprentice-heldout-eval.mjs` — held-out controlled eval set (not used for prompt tuning).
- `frontend/scripts/pwa-offline-probe.mjs` — production preview `:4173` offline reload via service worker.

## Backend focus

- Health/ready/status truthfulness
- 501 pending skill routes
- Auth/App Check rejection on privileged routes
- CORS allowlist
- Safe degraded mode without Firebase credentials

## Manual Chrome validation

Real inference and Master Studio end-to-end flows must be validated in Google Chrome. See the checklist in `docs/PROJECT_STATUS.md`. Do not claim Chrome results from Cursor's integrated browser.

## CI

- `.github/workflows/frontend-ci.yml`
- `.github/workflows/backend-ci.yml`
