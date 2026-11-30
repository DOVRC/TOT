# Project Status — TOT

Last updated: 2026-11-30 (COMPETITIVE_007 — local preview + Community Passport + rules review; Hosting still `1267e0b`)

## Live application

| Field | Value |
| --- | --- |
| Public URL | **https://tot-ai-44de9.web.app** |
| Repository | https://github.com/DOVRC/TOT |
| Branch | `main` |
| Hosting channel | `live` (classic Firebase Hosting) |
| Last Hosting release | 2026-11-30 ~13:03 local (second release after prod hardening) |
| Billing | Spark (free) — unchanged |

## Firebase project

| Field | Value |
| --- | --- |
| Display name | TOT AI |
| Project ID | `tot-ai-44de9` |
| Web app | TOT Web (`1:206867762760:web:69be81e46a83be5de0527d`) |
| Hosting URL | https://tot-ai-44de9.web.app |
| Analytics | Disabled |
| CLI default | `.firebaserc` → `tot-ai-44de9` |
| App Check | Production: reCAPTCHA Enterprise only. Debug provider: DEV + localhost only |
| Firestore | `(default)` STANDARD / FIRESTORE_NATIVE / `us-east1` |

## Phase completion

| Phase | Status |
| --- | --- |
| Phase 0 — Foundation | Complete |
| Phase 1 — Hybrid AI feasibility | Complete for hackathon feasibility scope |
| Phase 2 — Master Studio | Code complete; production Hosting + Chrome smoke verified |
| Phase 3 — Apprentice Mode | Private criterion assessment + corrective learning; fixture Skill Card accessible in production |
| Phase 4+ | Not started |

## Evidence categories

- **DEVELOPER-OBSERVED:** measured by the team in Google Chrome; agent did not independently reproduce via Cursor browser.
- **AGENT-VERIFIED:** reproduced by terminal/HTTP/code/browser checks in this workspace.
- **CODE/UNIT-VERIFIED:** automated tests or static configuration checks.
- **PENDING / LIMITED / BLOCKED:** deferred or only partially confirmed.

## Production Hosting deployment (2026-11-30) — AGENT-VERIFIED

| Action | Result |
| --- | --- |
| `firebase deploy --only hosting --project tot-ai-44de9` | **SUCCESS** — classic Hosting, 18 files |
| Public homepage HTTP | **200** |
| SPA routes (`/community`, `/master-studio`, `/diagnostics`, `/apprentice`, `/settings`) | **200** (rewrite → `index.html`) |
| `manifest.webmanifest` / `sw.js` / `registerSW.js` | **200** |
| Production strips localhost Fastify | CODE/UNIT-VERIFIED (`resolveApiBaseUrl` in PROD) |
| App Check debug provider in PROD | CODE/UNIT-VERIFIED gated by `import.meta.env.DEV` + localhost |
| Billing / App Hosting / paid infra | **NOT RUN** |

### Production Chrome runtime (developer profile)

| Check | Result |
| --- | --- |
| Homepage load | AGENT-VERIFIED |
| Firebase init | **ready** |
| Backend independence | **offline** (expected); Test E **PASSED** |
| Diagnostics Test A | **PASSED**, source **`IN_CLOUD`**, **2406 ms** |
| Diagnostics Test B | **PASSED**, source **`ON_DEVICE`**, **11432 ms**, output `local-ok` |
| Diagnostics Test C | **PASSED**, source **`ON_DEVICE`**, **13348 ms** |
| Google Authentication | AGENT-VERIFIED — Sign in with Google succeeded on Hosting domain |
| Community Library Firestore query | AGENT-VERIFIED — query succeeded (empty public set: “No published public skills matched”) |
| Master Studio | AGENT-VERIFIED — draft “Precision diagonal fold” load + SPA reload preserve |
| Apprentice Mode | AGENT-VERIFIED — fixture Skill Card “Precision diagonal fold” open without requiring Auth |
| Try TOT | AGENT-VERIFIED — opens Apprentice fixture without Auth |
| Ask TOT (Nano Chrome) | AGENT-VERIFIED — `PREFER_ON_DEVICE` → actual source **`ON_DEVICE`**, **24350 ms**; private data left device: No |
| Ask TOT cloud fallback (Nano-less browser) | **LIMITED** — not exercised; this Chrome has Gemini Nano |
| Offline PWA | Install affordance + `sw.js`/`manifest` **200**; offline reload **LIMITED** if not manually confirmed |

### App Check security

- Production attestation uses **reCAPTCHA Enterprise** (`ReCaptchaEnterpriseProvider`).
- Debug token activation is **not** enabled in production builds.
- Previously exposed localhost debug token: **DEVELOPER-CONFIRMED REVOKED** (2026-11-30). Do not recreate, expose, or reuse that token. See `docs/APPCHECK_DEBUG_TOKENS.md`. Revocation does not affect production reCAPTCHA attestation.

## Quality gates (pre-deploy / local)

#### Frontend

- lint: pass (warnings only)
- typecheck: pass
- test: **76 passed**
- build: pass (PWA service worker generated)
- local production preview: `http://127.0.0.1:4173/` (feature branch candidate)

#### Backend

- test: **16 passed** (validate API + public reads + security; Admin catalog may return explicit **503**)
- typecheck: pass
- Implemented: `GET /api/v1/skills`, `GET /api/v1/skills/:id`, `GET /api/v1/skills/:id/versions`, `POST /api/v1/skills/validate`
- Retired writes still **501** after Auth/App Check (`POST/PATCH/publish`)
- Frontend remains independent of Fastify

#### Firestore rules

- emulator (local branch): **16 passed** including nested card allowlist adversarial cases
- Review packet: `docs/FIRESTORE_RULES_REVIEW.md`
- **NOT deployed to production yet** — awaiting supervisor approval
- production rules/indexes: previously deployed baseline still live on `tot-ai-44de9`

## Competitive sprint candidate (`feature/final-competitive-release`)

- Shared validation + SHA-256 integrity + Skill Quality Gate
- Evidence Passport (Skill Card viewer + Community Library public surface)
- Adaptive learning + guided evidence capture (IndexedDB)
- Hybrid Hosting diagnostics A/B/C re-verified 2026-11-30 (IN_CLOUD / ON_DEVICE)
- Submission pack under `docs/submission/` + `docs/HUMAN_HANDOFF.md`

## Remaining manual actions

1. ~~Revoke previously exposed App Check debug token~~ — developer-confirmed revoked.
2. Supervisor release review → merge/push/deploy Hosting (+ rules only if approved).
3. Optional: disposable Community Skill Card for non-empty Library demo.
4. Optional: Ask TOT `IN_CLOUD` fallback on Nano-less browser (public text only).
5. Human: demo video + Devpost submit.
