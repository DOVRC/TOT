# Project Status — TOT

Last updated: 2026-11-30 (Firebase production integration — rules/indexes deployed)

## Firebase project

| Field | Value |
| --- | --- |
| Display name | TOT AI |
| Project ID | `tot-ai-44de9` |
| Web app | TOT Web |
| Hosting URL | https://tot-ai-44de9.web.app |
| Billing | Spark (free) |
| Analytics | Disabled |
| CLI default | `.firebaserc` → `tot-ai-44de9` |
| App Check | reCAPTCHA Enterprise + localhost debug provider |
| Firestore | `(default)` STANDARD / FIRESTORE_NATIVE / `us-east1` |

## Phase completion

| Phase | Status |
| --- | --- |
| Phase 0 — Foundation | Complete |
| Phase 1 — Hybrid AI feasibility | Complete for hackathon feasibility scope |
| Phase 2 — Master Studio | Code complete; Chrome cloud synthesis DEVELOPER-OBSERVED unblocked after App Check |
| Phase 3 — Apprentice Mode | Private criterion assessment + corrective learning; Chrome ON_DEVICE runtime AGENT-VERIFIED (accuracy caveats) |
| Phase 4+ | Not started |

## Evidence categories

- **DEVELOPER-OBSERVED:** measured by the team in Google Chrome; agent did not independently reproduce via Cursor browser.
- **AGENT-VERIFIED:** reproduced by terminal/HTTP/code/browser checks in this workspace.
- **CODE/UNIT-VERIFIED:** automated tests or static configuration checks.
- **PENDING / LIMITED / BLOCKED:** deferred or only partially confirmed.

## Firebase production integration (2026-11-30)

### Deployments (authorized — rules/indexes only)

| Action | Result |
| --- | --- |
| `firebase.json` rules path | AGENT-VERIFIED → `firebase/firestore.rules` |
| Target project / DB | AGENT-VERIFIED → `tot-ai-44de9` / `(default)` STANDARD |
| Rules emulator suite | AGENT-VERIFIED → **11 passed** |
| `firebase deploy --only firestore:rules --project tot-ai-44de9` | **SUCCESS** (compiled; already up to date; released) |
| Composite index `skills(visibility, publicationStatus)` | AGENT-VERIFIED in `firebase/firestore.indexes.json` |
| `firebase deploy --only firestore:indexes --project tot-ai-44de9` | **SUCCESS** |
| Hosting deploy | **NOT RUN** (not authorized) |
| Billing changes | **NOT RUN** |

### Runtime verification (this integration pass)

| Check | Classification | Result |
| --- | --- | --- |
| Community Library Firestore query | AGENT-VERIFIED | Empty library message (no published docs); query completed without index/rules errors |
| Google Auth UI present | AGENT-VERIFIED | Settings → Sign in with Google |
| Google Auth interactive login | BLOCKED in Cursor IDE browser | `auth/popup-blocked`; redirect fallback added. **Requires developer Chrome** |
| Authenticated publish → version → Community download | PENDING | Blocked on interactive Auth |
| Private photos / practice never sync | CODE/UNIT-VERIFIED | Sanitize allowlist + `publish-privacy` regression; IndexedDB `neverSync` |
| Diagnostics Test A (Cursor IDE browser) | AGENT-VERIFIED **FAILED** | App Check 403 on `firebasevertexai.googleapis.com` |
| Diagnostics Test A (developer Chrome) | DEVELOPER-OBSERVED | **PASSED**, `IN_CLOUD`, **1810 ms** (manual config report) |
| Gemini Nano availability | DEVELOPER-OBSERVED | available (Chrome); Cursor browser reports `downloadable` only |
| Master Studio cloud synthesis | PENDING agent re-run | Code path `ONLY_IN_CLOUD` + consent intact; Cursor browser App Check still 403 |

### Developer Chrome instructions (Auth + publish)

1. Open Google Chrome (profile where Diagnostics Test A already PASSED).
2. Visit `http://127.0.0.1:5173/settings` (authorized domain).
3. Allow popups for this origin if prompted.
4. Click **Sign in with Google** and complete the account chooser.
5. Confirm Settings shows signed-in email/uid.
6. Open Master Studio → Transfer on a human-approved Skill Card → authorize publication consent → **Publish metadata to Firestore**.
7. Open Community Library → Refresh → inspect version → Download into IndexedDB.
8. Confirm practice photographs remain local (`neverSync`); no photo blobs in Firestore Console.

### Quality gates (this pass)

#### Frontend

- lint: pass
- typecheck: pass
- test: **59 passed** / 20 files (includes `publish-privacy`, `auth-session`)
- build: pass

#### Backend

- lint/typecheck/build: pass
- test: **10 passed** / 3 files
- Skill HTTP routes remain explicit **501**

#### Firestore rules

- emulator: **11 passed**
- production rules: **deployed** to `tot-ai-44de9`

## Phase 1 developer-observed AI results

Earlier session (unchanged baseline):

| Test | Result | Source | Latency |
| --- | --- | --- | --- |
| A Cloud `ONLY_IN_CLOUD` | PASSED | IN_CLOUD | 3004 ms |
| B Local `ONLY_ON_DEVICE` | PASSED | ON_DEVICE | 2777 ms |
| C Hybrid `PREFER_ON_DEVICE` | PASSED | ON_DEVICE | 20173 ms |
| D Local visual `ONLY_ON_DEVICE` | PASSED | ON_DEVICE | 33475 ms |

Manual config re-check (production integration): Test A **PASSED** `IN_CLOUD` **1810 ms**.

## Phase 2 capability matrix (delta)

| Capability | Classification |
| --- | --- |
| Cloud Skill Card synthesis (`ONLY_IN_CLOUD`) | DEVELOPER-OBSERVED path unblocked for Diagnostics A; Master Studio synthesis still PENDING end-to-end agent confirmation |
| Remote skill publication / Firestore rules | **DEPLOYED** + emulator **11/11**; end-to-end publish PENDING Auth |
| Community Library UI | AGENT-VERIFIED empty discovery against live Firestore |
| Authentication Google provider | DEVELOPER-OBSERVED enabled; agent interactive login BLOCKED (`popup-blocked`) |
| Production Hosting deploy | BLOCKED until explicit authorization |

## Inference privacy inventory

| Operation | Classification | Mode | Cloud fallback |
| --- | --- | --- | --- |
| `master.private_example_analysis` | PRIVATE_LOCAL_ONLY | ONLY_ON_DEVICE | Forbidden |
| `master.contrastive_observation_compare` | PRIVATE_LOCAL_ONLY | ONLY_ON_DEVICE | Forbidden |
| `master.skill_card_cloud_synthesis` | APPROVED_FOR_CLOUD | ONLY_IN_CLOUD | N/A (explicit consent) |
| `apprentice.private_criterion_assessment` | PRIVATE_LOCAL_ONLY | ONLY_ON_DEVICE | Forbidden |
| `apprentice.public_skill_explanation` (Ask TOT) | PUBLIC | PREFER_ON_DEVICE | Permitted for public text only |

Private expert/practice photographs: IndexedDB only (`neverSync: true`). Sanitizer rejects `localAssetKey` / practice histories before any Firestore write.

## Git / secrets

- Active branch: `development/overnight` (local checkpoints; do not push without authorization).
- No root `package.json` workspace.
- `frontend/.env.local` and `backend/.env.local` are gitignored.
- Do not commit App Check debug tokens or service-account JSON.

## Remaining blockers

1. Interactive Google Auth + authenticated publish / Community download in developer Chrome (agent cannot complete popup Auth).
2. Cursor IDE browser Diagnostics Test A still App Check 403 — use developer Chrome for cloud inference confirmation.
3. Master Studio cloud synthesis end-to-end AGENT re-verification after Auth.
4. Hosting deploy / billing / GitHub push / hackathon submit — not authorized.

## Next phase

Complete developer Chrome Auth → publish → Community download checklist; optionally re-run Master Studio cloud synthesis; keep Spark plan.
