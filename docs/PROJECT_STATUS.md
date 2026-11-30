# Project Status — TOT

Last updated: 2026-11-30 (ITERATION_009 security closure / Ask TOT / demo readiness)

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
| Phase 2 — Master Studio | Code complete; Chrome runtime partially AGENT-VERIFIED (see checklist) |
| Phase 3 — Apprentice Mode | Private criterion assessment + corrective learning; Chrome ON_DEVICE runtime AGENT-VERIFIED (accuracy caveats) |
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
| Multi-stage Master Studio UI (define → transfer) | AGENT-VERIFIED through Consent/Synthesize; Card/Transfer blocked by App Check |
| Skill draft create / autosave / restore (IndexedDB) | AGENT-VERIFIED + CODE/UNIT-VERIFIED |
| Step create / reorder / edit | AGENT-VERIFIED + CODE/UNIT-VERIFIED |
| Correct/incorrect example capture + private blob storage | AGENT-VERIFIED (synthetic PNGs; IndexedDB private local asset) |
| Client-side image resize / size / MIME validation | CODE/UNIT-VERIFIED |
| Contrastive analysis via Firebase AI Logic (`ONLY_ON_DEVICE`) | AGENT-VERIFIED after structured-output coercion fix |
| Private image cloud fallback rejection | CODE/UNIT-VERIFIED; runtime kept `Private data left device: No` |
| Observation provenance + expert accept/edit/reject | AGENT-VERIFIED (5 observations accepted) |
| Explicit cloud consent + fingerprint invalidation | AGENT-VERIFIED (`photographsIncluded: false`) |
| Cloud Skill Card synthesis (`ONLY_IN_CLOUD`) with Zod validation | BLOCKED at runtime by App Check 403 on `firebasevertexai.googleapis.com` |
| Rejection of fabricated observation/step references | CODE/UNIT-VERIFIED |
| Skill Card human approval before share/export | CODE/UNIT-VERIFIED |
| Portable export/import (`tot-portable-skill` v1) | CODE/UNIT-VERIFIED |
| Local Skill Library browse/search/open | IMPLEMENTED BUT NOT RUNTIME-VERIFIED |
| Apprentice Mode Skill Card viewer | IMPLEMENTED BUT NOT RUNTIME-VERIFIED |
| Backend independence for local drafts | CODE present (no backend calls in Master Studio draft path) |
| Remote skill publication / Firestore sync | IMPLEMENTED_UNVERIFIED (client path + local rules tests; rules not deployed) |
| Community Library UI | IMPLEMENTED_UNVERIFIED (code path; empty/fail gracefully without deployed data) |
| Apprentice visual assessment | AGENT-VERIFIED ON_DEVICE (synthetic fixtures; see ITERATION_004 notes) |
| Production Hosting deploy | BLOCKED until explicit authorization |

## ITERATION_008 product workflow audit

Evidence labels required by supervisor:

| Workflow | Classification | Notes |
| --- | --- | --- |
| Master Studio capture → analyze → review → consent → synthesize → save | BLOCKED (synthesize) / RUNTIME_VERIFIED (local stages) | Cloud synthesis blocked by App Check 403; local ON_DEVICE analysis AGENT-VERIFIED |
| Apprentice practice → assess → correct → retry → resume | RUNTIME_VERIFIED + AUTOMATED_TEST_VERIFIED | Synthetic fixtures; accuracy caveats remain |
| My Library browse / import / export / practice | AUTOMATED_TEST_VERIFIED (portable) / IMPLEMENTED_UNVERIFIED (full UI browse) | Local IndexedDB; no backend required |
| Community Library discover / download / inspect | IMPLEMENTED_UNVERIFIED | UI + Firestore client queries; runtime empty until rules/data deployed |
| Authentication sign-in / restore / sign-out | IMPLEMENTED_UNVERIFIED | UI + session helpers; Console Google provider may be disabled |
| Publication approve / authorize / publish / version | AUTOMATED_TEST_VERIFIED (sanitize/allowlist) / IMPLEMENTED_UNVERIFIED (end-to-end publish) | Consent bound to contentVersion; rules emulator-verified locally |
| Offline reload / open skills / restore sessions | RUNTIME_VERIFIED | Production preview `:4173` SW offline; Vite `:5173` offline reload fails |
| Backend unavailable | RUNTIME_VERIFIED / AUTOMATED_TEST_VERIFIED | Local Master Studio + Apprentice paths do not require backend; skill HTTP remains 501 |

## Inference operations (Master Studio)

| Operation | Classification | Mode | Notes |
| --- | --- | --- | --- |
| `master.private_example_analysis` | `PRIVATE_LOCAL_ONLY` | `ONLY_ON_DEVICE` | Per-photo visual analysis; no cloud fallback |
| `master.contrastive_observation_compare` | `PRIVATE_LOCAL_ONLY` | `ONLY_ON_DEVICE` | Compares structured notes only |
| `master.skill_card_cloud_synthesis` | `APPROVED_FOR_CLOUD` | `ONLY_IN_CLOUD` | Requires bound consent; no photographs |

## Quality checks (ITERATION_009)

### Frontend

- typecheck: pass
- test: **54 passed** / 17 files (includes Ask TOT privacy unit tests)
- Community Library `/community` + Apprentice **Ask TOT** panel

### Backend

- lint/typecheck/build: pass
- test: **10 passed** / 3 files
- Skill HTTP routes remain explicit **501** (OpenAPI notes authoritative Firestore client path)

### Firestore rules (local emulator only)

- `firebase emulators:exec --only firestore "npm --prefix firebase test"` → **7 passed**
- Extra cases: unpublished version anonymous deny; cross-user version create deny
- Still **not** production-deployed rules

## Inference privacy inventory (ITERATION_009 Task B)

| Operation | Classification | Mode | Cloud fallback |
| --- | --- | --- | --- |
| `master.private_example_analysis` | PRIVATE_LOCAL_ONLY | ONLY_ON_DEVICE | Forbidden |
| `master.contrastive_observation_compare` | PRIVATE_LOCAL_ONLY | ONLY_ON_DEVICE | Forbidden |
| `master.skill_card_cloud_synthesis` | APPROVED_FOR_CLOUD | ONLY_IN_CLOUD | N/A (explicit consent); **runtime BLOCKED** App Check 403 |
| `apprentice.private_criterion_assessment` | PRIVATE_LOCAL_ONLY | ONLY_ON_DEVICE | Forbidden |
| `apprentice.public_skill_explanation` (Ask TOT) | PUBLIC | PREFER_ON_DEVICE | Permitted in policy for public text only; **cloud path NOT runtime-verified** |

Client allowlist + consent binding ≠ server enforcement. Rules emulator covers ownership/immutability/private keys; atomic meta+version publication and allowlist-of-all-fields are **not** fully expressible in rules alone.

## Git / secrets

- Active branch: `development/overnight` (local checkpoints; do not push/deploy without authorization).
- No root `package.json` workspace.
- `frontend/.env.local` and `backend/.env.local` are gitignored.
- Private expert/practice photographs stored only in IndexedDB (`neverSync: true`).
- Do not commit App Check debug tokens or service-account JSON.

## Manual Chrome validation checklist (developer)

ITERATION_002 Chrome runtime (2026-11-30, agent via Playwright CDP on Chrome 158 with Gemini Nano flags):

1. Create a new skill in Master Studio — **PASSED**
2. Add correct + incorrect photographs — **PASSED** (synthetic PNGs; shown as `private local asset`)
3. On-device contrastive analysis — **PASSED** after fix (`Actual source: ON_DEVICE`, private data left device: No; example duration ~41s end-to-end). Prior failure: Zod `STRUCTURED_OUTPUT_VALIDATION_FAILED` when Nano returned object/string shapes for list fields — fixed via `coerceStringList` + stricter prompts.
4. Inspect/accept observations — **PASSED** (5 AI suggestions accepted)
5. Consent payload excludes images — **PASSED** (`photographsIncluded: false`)
6. Authorize cloud synthesis; confirm `IN_CLOUD` — **BLOCKED** (`AppCheck` HTTP 403 fetching Vertex AI / `AI/error`). Did **not** fabricate success.
7. Review card; approve and save locally — **NOT REACHED** (blocked by #6)
8. Skill Library + Apprentice Mode — **NOT REACHED**
9. Export/import portable JSON — **NOT REACHED**
10. Stop backend; drafts/library still work — **PENDING** (backend was online during this run)
11. Optional offline PWA preview — **NOT RUN**

Local model notes: Playwright ephemeral Chrome profiles report `Local model: unavailable` (`AI/api-not-enabled`). Chrome launched with Prompt API / on-device model flags reached `downloadable` → `downloading` → `available`.

## App Check (ITERATION_003 Task A)

Diagnostics **Test A** (`ONLY_IN_CLOUD`) failed on both:

- Temporary Chrome profile (`tot-chrome-ai-profile`, CDP `:9333`)
- Default Google Chrome profile used for local Master Studio

Sanitized error: `AppCheck: Fetch server returned an HTTP error status. HTTP status: 403. (appCheck/fetch-status-error)`.

**Did not** disable App Check, weaken enforcement, enable billing, or commit debug tokens. Likely human action: open DevTools console on localhost, copy the App Check debug token, register under Firebase Console → App Check → Manage debug tokens, reload.

## Apprentice Mode (ITERATION_003–004)

- Fixture Skill Card: `fixture-precision-diagonal-fold-v1` (handcrafted; labeled FIXTURE; not cloud-synthesized).
- Operation `apprentice.private_criterion_assessment` with `PRIVATE_LOCAL_ONLY` / `ONLY_ON_DEVICE`; aborts on `IN_CLOUD`.
- Structured output profile `apprentice_criterion` (separate from Master Studio `master_visual` schema) — required for valid Nano JSON.
- Criterion statuses: `SATISFIED` | `NOT_SATISFIED` | `INSUFFICIENT_EVIDENCE` | `NOT_APPLICABLE`.
- Practice photos: IndexedDB `practice_photo` + `neverSync: true`; delete-from-device control in UI.
- Corrective learning: attempt history, criterion deltas, escalating progressive hints, criterion corrective hints, manual practice mode (`inferenceSource: UNKNOWN`, never claims ON_DEVICE success).
- CODE/UNIT-VERIFIED: apprentice assessment + learning + App Check error formatting tests.

### ITERATION_004 Chrome ON_DEVICE probe (AGENT-VERIFIED, synthetic PNGs)

| Case | Overall | Source | Latency (UI) | Notes |
| --- | --- | --- | --- | --- |
| Correct synthetic triangle | `pass` | `ON_DEVICE` | ~29003 ms | All criteria SATISFIED |
| Incorrect skewed crease | `abstain` | `ON_DEVICE` | ~16833 ms | Mixed NOT_SATISFIED / INSUFFICIENT_EVIDENCE |
| Ambiguous noise | `pass` | `ON_DEVICE` | ~11337 ms | **Accuracy miss** — model should have abstained; valid JSON ≠ correct judgment |

Private data left device: No (UI). Do not treat Nano accuracy as verified for real origami photos.

### Offline / backend independence

- Dev-server full reload while offline: **FAILED** (Vite not SW-cached).
- **Production preview (`vite preview` :4173):** AGENT-VERIFIED offline reload — SW ready, Apprentice shell visible while Browser: offline (ITERATION_005).
- Local Apprentice assessment path does not require backend.

### App Check containment UX

- `formatInferenceUserError` / `APP_CHECK_DENIED` sanitize 403s and point to `docs/APPCHECK_DEBUG_TOKENS.md`.
- Failed cloud synthesis preserves draft/consent; does not invent a Skill Card.
- Token registration remains a **suspected** remediation until cloud inference succeeds.

## Evidence-first assessment (ITERATION_005)

- Model schema extended with `evidenceAvailability` (`CLEAR|PARTIAL|OBSCURED|NOT_OBSERVABLE`), `featureVisible`, `evidenceSufficient`, `supportingObservation`, `evaluable`.
- Deterministic post-model invariants downgrade unsafe `SATISFIED` / mandatory `NOT_APPLICABLE` when evidence is weak (CODE/UNIT-VERIFIED).
- Acceptance criteria optional fields: camera perspective, required features, capture guidance, recapture suggestions, mandatory flag (legacy cards remain valid).
- Capture guidance + recapture UX on Apprentice page; retry preserves attempt history.

### Held-out synthetic eval (AGENT-VERIFIED, not prompt-tuning set)

| Case | Expected | Obtained | Source |
| --- | --- | --- | --- |
| correct-fold | pass | abstain | ON_DEVICE (~25s) — false negative / over-abstention |
| misaligned-corners | needs_work/abstain | abstain | ON_DEVICE |
| uneven-edges | needs_work/abstain | abstain | ON_DEVICE |
| partially-covered | abstain | abstain | ON_DEVICE |
| severely-blurred | abstain | abstain | ON_DEVICE |
| unrelated-object | abstain | abstain | ON_DEVICE |
| blank-image | abstain | abstain | ON_DEVICE |

- False acceptance rate on judged held-out set: **0**
- Correct assessment rate (including false negative on correct-fold): **6/7 ≈ 0.86**
- Tradeoff: evidence-first invariants eliminated ambiguous false passes but can over-abstain on clear synthetic “correct” folds.

## Assessment calibration (ITERATION_006)

Root cause of 7/7 abstention: overall status treated any `INSUFFICIENT_EVIDENCE` row as global abstain, masking `NOT_SATISFIED` on other criteria. Also PARTIAL+SATISFIED was always downgraded.

Fixes:
- `needs_work` wins when any criterion is `NOT_SATISFIED`.
- PARTIAL only blocks pass when `evidenceSufficient=false`.
- Prompt clarifies CLEAR visible failures → `NOT_SATISFIED`.

Calibration probe (ON_DEVICE):
| Case | Expected | Obtained |
| --- | --- | --- |
| correct-fold | pass | needs_work (still over-strict; not abstain) |
| misaligned-corners | needs_work | needs_work |
| blank-image | abstain | abstain |

## Firebase Auth (ITERATION_006)

- Frontend session helper: Google popup sign-in / sign-out / `onAuthStateChanged` restore.
- Settings UI: optional account panel; local Master Studio / Apprentice remain usable signed out.
- Does **not** enable Google provider in Console; surfaces `auth/operation-not-allowed` if disabled.
- Backend Admin Auth verification already present; skill APIs remain **501**.

## Firestore publication (ITERATION_007–008)

**Implemented in code (not cloud-deployed without authorization):**
- Client repositories: `publishSkillToFirestore`, `listPublishedSkillsFromFirestore`, `getPublishedSkillVersion`.
- **Allowlist** sanitization (`FIRESTORE_*_ALLOWED_KEYS`) at skill/step/example/criterion levels; rejects `localAssetKey`.
- Publication consent subject `skill_card_remote_publication` bound to skillId + contentVersion (+ payload fingerprint); publish refuses mismatched/invalidated consent.
- Master Studio transfer UI: “Publish metadata to Firestore” (requires Auth + human-approved card).
- Community Library page: discover / filter / inspect version / download to IndexedDB / offline-ready indicator; graceful Firestore failure.
- `firebase/firestore.rules` + **local emulator unit tests** (owner, immutable versions, public read, private-key denial, unknown collection deny).

**Backend HTTP skill APIs:**
- Classified **redundant** relative to Firestore client; remain **501** (no fake Admin success).
- Auth/App Check still enforced on mutation routes (automated tests).

**Still required (human / authorized deploy):**
- `firebase deploy --only firestore:rules` (not run).
- Enable Google Auth provider if sign-in returns `auth/operation-not-allowed`.
- App Check debug token for cloud synthesis.
- End-to-end publish + Community download against live project after rules deploy.

## Remaining Firebase / local actions

1. Register / rotate localhost App Check debug token (human).
2. Tune evidence-first thresholds to reduce false negatives on clear correct folds (without raising false accepts).
3. Authorized deploy of Firestore rules + optional Hosting.
4. Enable Google Auth provider for publication sign-in.
5. Keep Spark plan; do not enable billing unless authorized.

## Next phase

Unblock App Check + authorized rules deploy; runtime-verify publication and Community Library against `tot-ai-44de9`.
