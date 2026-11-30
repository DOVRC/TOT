# Experimental evaluation report — TOT

Evidence is labeled. **No fabricated runtime results.**

## On-device Apprentice assessment (AGENT-VERIFIED)

Source: overnight Chrome / Gemini Nano probes recorded in `docs/PROJECT_STATUS.md`.

| Suite | Outcome |
| --- | --- |
| Initial ON_DEVICE practice (synthetic) | Correct fold `pass`; incorrect `abstain`; ambiguous noise false-pass later mitigated |
| Evidence-first held-out (7 cases) | **0** false accepts; correct-fold over-abstention then calibrated |
| Calibration (post overall-status fix) | misaligned → `needs_work`; blank → `abstain`; correct-fold still over-strict (`needs_work`) |

Inference: `apprentice.private_criterion_assessment` · `PRIVATE_LOCAL_ONLY` · `ONLY_ON_DEVICE`.

## Master Studio hybrid

| Stage | Evidence |
| --- | --- |
| On-device contrastive analysis | AGENT-VERIFIED (`ON_DEVICE`) after structured-output coercion |
| Cloud Skill Card synthesis | **BLOCKED** App Check HTTP 403 — not claimed successful |
| Manual finalization | CODE/UNIT-VERIFIED `MANUALLY_AUTHORED` path (I012) |

## Offline / independence

| Check | Result |
| --- | --- |
| Production preview `:4173` offline reload | AGENT-VERIFIED |
| Vite `:5173` offline full reload | FAILED (expected without SW) |
| Backend stopped for local paths | Designed independent; skill HTTP remains 501 |

## Automated regression (I012)

| Suite | Result |
| --- | --- |
| Frontend Vitest | 56/56 |
| Backend Vitest | 10/10 |
| Firestore rules emulator | 11/11 |

## Not evaluated / blocked

- Real origami photograph accuracy certification  
- Production Firestore rules post-deploy  
- Ask TOT cloud fallback success  
- Live Community Library population  
