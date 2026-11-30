# Project Status — TOT

Last updated: 2026-11-30 (Phase 2 Master Studio closeout)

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

## Phase completion

| Phase | Status |
| --- | --- |
| Phase 0 — Foundation | Complete |
| Phase 1 — Hybrid AI feasibility | Complete for hackathon feasibility scope |
| Phase 2 — Master Studio | Complete at code level; Chrome runtime pending developer validation |
| Phase 3 — Apprentice Mode | Viewer ready; assessment not started |
| Phase 4+ | Not started |

## Evidence categories

- **DEVELOPER-OBSERVED:** measured by the team in Google Chrome; agent did not independently reproduce via Cursor browser.
- **AGENT-VERIFIED:** reproduced by terminal/HTTP/code checks in this workspace.
- **CODE/UNIT-VERIFIED:** automated tests or static configuration checks.
- **PENDING / LIMITED / BLOCKED:** deferred or only partially confirmed.

## Phase 1 developer-observed AI results (unchanged)

User-provided runtime observations from an earlier session. Not independently reproduced by this Phase 2 agent:

| Test | Result | Source | Latency |
| --- | --- | --- | --- |
| A Cloud `ONLY_IN_CLOUD` | PASSED | IN_CLOUD | 3004 ms |
| B Local `ONLY_ON_DEVICE` | PASSED | ON_DEVICE | 2777 ms |
| C Hybrid `PREFER_ON_DEVICE` | PASSED | ON_DEVICE | 20173 ms |
| D Local visual `ONLY_ON_DEVICE` | PASSED | ON_DEVICE | 33475 ms |

- Test D analyzed an origami photograph and returned structured JSON validated by Zod.
- `LanguageModel.availability()` returned **available**.

## Phase 2 capability matrix

| Capability | Classification |
| --- | --- |
| Multi-stage Master Studio UI (define → transfer) | IMPLEMENTED BUT NOT RUNTIME-VERIFIED |
| Skill draft create / autosave / restore (IndexedDB) | CODE/UNIT-VERIFIED |
| Step create / reorder / edit | CODE/UNIT-VERIFIED |
| Correct/incorrect example capture + private blob storage | IMPLEMENTED BUT NOT RUNTIME-VERIFIED (unit validates shape/MIME) |
| Client-side image resize / size / MIME validation | CODE/UNIT-VERIFIED |
| Contrastive analysis via Firebase AI Logic (`ONLY_ON_DEVICE`) | IMPLEMENTED BUT NOT RUNTIME-VERIFIED (adapter mocked in tests) |
| Private image cloud fallback rejection | CODE/UNIT-VERIFIED |
| Observation provenance + expert accept/edit/reject | CODE/UNIT-VERIFIED |
| Explicit cloud consent + fingerprint invalidation | CODE/UNIT-VERIFIED |
| Cloud Skill Card synthesis (`ONLY_IN_CLOUD`) with Zod validation | IMPLEMENTED BUT NOT RUNTIME-VERIFIED (adapter mocked in tests) |
| Rejection of fabricated observation/step references | CODE/UNIT-VERIFIED |
| Skill Card human approval before share/export | CODE/UNIT-VERIFIED |
| Portable export/import (`tot-portable-skill` v1) | CODE/UNIT-VERIFIED |
| Local Skill Library browse/search/open | IMPLEMENTED BUT NOT RUNTIME-VERIFIED |
| Apprentice Mode Skill Card viewer | IMPLEMENTED BUT NOT RUNTIME-VERIFIED |
| Backend independence for local drafts | CODE present (no backend calls in Master Studio draft path) |
| Remote skill publication / Firestore sync | NOT IMPLEMENTED (APIs remain 501) |
| Apprentice visual assessment | NOT IMPLEMENTED (Phase 3) |
| Production Hosting deploy | BLOCKED until explicit authorization |

## Inference operations (Master Studio)

| Operation | Classification | Mode | Notes |
| --- | --- | --- | --- |
| `master.private_example_analysis` | `PRIVATE_LOCAL_ONLY` | `ONLY_ON_DEVICE` | Per-photo visual analysis; no cloud fallback |
| `master.contrastive_observation_compare` | `PRIVATE_LOCAL_ONLY` | `ONLY_ON_DEVICE` | Compares structured notes only |
| `master.skill_card_cloud_synthesis` | `APPROVED_FOR_CLOUD` | `ONLY_IN_CLOUD` | Requires bound consent; no photographs |

## Quality checks (this Phase 2 session)

### Frontend

- lint: pass
- typecheck: pass
- test: **26 passed** / 9 files
- build: pass (`dist/sw.js` generated)

### Backend

- lint: pass
- typecheck: pass
- test: **8 passed** / 3 files
- build: pass

## Git / secrets

- No commits yet on `main` (entire tree untracked).
- No root `package.json` workspace.
- `frontend/.env.local` and `backend/.env.local` are gitignored.
- Private expert photographs stored only in IndexedDB (`neverSync: true`).
- Do not commit App Check debug tokens or service-account JSON.

## Manual Chrome validation checklist (developer)

Do **not** treat these as passed until executed in Google Chrome:

1. Create a new skill in Master Studio (title/category optional expansion).
2. Add a correct photograph and an incorrect photograph for a step.
3. Run on-device contrastive analysis; confirm actual source `ON_DEVICE` and private-data-left-device = No.
4. Inspect generated observations; accept/edit/reject; add an expert observation.
5. Open consent stage; verify payload contains no images.
6. Authorize cloud synthesis; generate Skill Card; confirm `IN_CLOUD` source.
7. Review card; approve and save locally.
8. Open from Skill Library; open in Apprentice Mode; navigate steps.
9. Export approved JSON; re-import; confirm library entry.
10. Stop backend; confirm Master Studio drafts and library still work.
11. Optional: offline PWA reload on `npm run preview` (`:4173`).

## Remaining Firebase / local actions

1. Backend ADC / `GOOGLE_APPLICATION_CREDENTIALS` for privileged Admin ops.
2. Auth + Firestore when starting publication (Phase 4).
3. Deploy only with explicit authorization.
4. Keep Spark plan; do not enable billing unless authorized.

## Next phase

**Phase 3 — Apprentice Mode assessment**

1. Private practice photograph capture.
2. On-device criterion evaluation with abstention.
3. Progressive hints without inventing confidence percentages.
4. Keep Master Studio privacy boundaries intact.
