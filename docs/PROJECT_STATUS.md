# Project Status — TOT

Last updated: 2026-11-30 (FINAL sprint release candidate — see `docs/FINAL_SPRINT_REPORT.md` / `docs/HUMAN_HANDOFF.md`)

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
| Phase 2 — Master Studio | Code complete; FINAL sprint AGENT-VERIFIED cloud synthesis + local save/Library/Apprentice |
| Phase 3 — Apprentice Mode | Private criterion assessment + corrective learning; correct-diagonal ON_DEVICE AGENT-VERIFIED; incorrect/ambiguous LIMITED |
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
| Community Library Firestore query | AGENT-VERIFIED | Live query OK; FINAL sprint published/downloaded/unpublished QA skills |
| Google Auth UI present | AGENT-VERIFIED | Settings → Sign in with Google |
| Google Auth interactive login | AGENT-VERIFIED in developer Chrome/Brave | Cursor IDE browser still popup-blocked (non-authoritative) |
| Authenticated publish → version → Community download | AGENT-VERIFIED | Soft-unpublish / archive cleanup recorded |
| Private photos / practice never sync | CODE/UNIT-VERIFIED | Sanitize allowlist + `publish-privacy` regression; IndexedDB `neverSync` |
| Diagnostics Test A (Cursor IDE browser) | AGENT-VERIFIED **FAILED** | App Check 403 on `firebasevertexai.googleapis.com` |
| Diagnostics Test A (developer Chrome) | AGENT-VERIFIED | **PASSED**, `IN_CLOUD`, **2129 ms** (FINAL sprint; earlier DEVELOPER-OBSERVED 1810 ms) |
| Diagnostics B / C | AGENT-VERIFIED | `ON_DEVICE` 13592 ms / 18061 ms |
| Gemini Nano availability | AGENT-VERIFIED | available (developer Chrome); Brave cloud-only; Cursor browser non-authoritative |
| Master Studio cloud synthesis | AGENT-VERIFIED | Consented synthetic payload → Skill Card; manual path still distinguishable |
| Ask TOT | AGENT-VERIFIED | `PREFER_ON_DEVICE` → `ON_DEVICE` 22884 ms; JSON coercion improved FINAL_SPRINT_005 |
| Correct-fold Apprentice assess | AGENT-VERIFIED | `pass` / 3×SATISFIED / CLEAR / `ON_DEVICE` 40149 ms |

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
- test: **62 passed** / 20 files (FINAL_SPRINT_005)
- build: pass (PWA service worker generated)

#### Backend

- lint/typecheck/build: pass
- test: **10 passed** / 3 files
- Skill HTTP routes remain explicit **501**

#### Firestore rules

- emulator: **12 passed**
- production rules: **deployed** earlier to `tot-ai-44de9` (verify Console if further edits land)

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
| Cloud Skill Card synthesis (`ONLY_IN_CLOUD`) | AGENT-VERIFIED (FINAL sprint consented synthetic payload) |
| Remote skill publication / Firestore rules | **DEPLOYED** + emulator **12/12**; publish/download/unpublish AGENT-VERIFIED |
| Community Library UI | AGENT-VERIFIED discovery + download |
| Authentication Google provider | AGENT-VERIFIED in developer browser; Cursor IDE popup-blocked remains non-authoritative |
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

1. Rotate previously exposed App Check debug token (human Console).
2. Hosting deploy + production App Check / cloud smoke — not authorized this sprint.
3. Public GitHub push, Devpost, demo video — human.
4. Incorrect/ambiguous Nano cases not reconfirmed after `kErrorUnknown` transients.
5. Ask TOT automatic cloud fallback not observed on Nano-capable Chrome.
6. Stronger accuracy claims need original authorized photographs (synthetics labeled only).

## Next phase

Follow `docs/HUMAN_HANDOFF.md`: token rotation → optional Hosting → production smoke → video → Devpost. Keep Spark plan.
