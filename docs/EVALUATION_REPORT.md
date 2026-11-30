# Experimental evaluation report — TOT

Evidence is labeled. **No fabricated runtime results.**

## Diagnostics (FINAL sprint AGENT-VERIFIED)

| Test | Mode | Actual source | Latency |
| --- | --- | --- | --- |
| A | ONLY_IN_CLOUD | IN_CLOUD | 2129 ms |
| B | ONLY_ON_DEVICE | ON_DEVICE | 13592 ms |
| C | PREFER_ON_DEVICE | ON_DEVICE | 18061 ms |

## On-device Apprentice assessment

| Suite | Outcome | Classification |
| --- | --- | --- |
| Correct synthetic diagonal | `pass`, 3×SATISFIED CLEAR, ON_DEVICE 40149 ms | AGENT-VERIFIED |
| Misaligned corners | Transient Nano `kErrorUnknown` (2 attempts) | LIMITED |
| Incorrect / ambiguous / blurred / unrelated | Not reconfirmed this sprint after Nano transients | PENDING |
| Earlier overnight held-out suite | Evidence-first reduced false accepts; over-abstention then calibrated | HISTORICAL |

Inference: `apprentice.private_criterion_assessment` · `PRIVATE_LOCAL_ONLY` · `ONLY_ON_DEVICE`.

## Ask TOT

| Check | Result |
| --- | --- |
| Requested mode | PREFER_ON_DEVICE |
| Actual source | ON_DEVICE 22884 ms |
| Payload | Public Skill Card text only |
| Cloud fallback | Not observed (Nano available) |
| JSON rendering | Coercion for fences/prose added FINAL_SPRINT_005 |

## Master Studio hybrid

| Stage | Evidence |
| --- | --- |
| On-device contrastive analysis | AGENT-VERIFIED ON_DEVICE |
| Cloud Skill Card synthesis | AGENT-VERIFIED after exact-payload consent (synthetic QA) |
| Manual finalization | CODE/UNIT-VERIFIED `MANUALLY_AUTHORED` remains distinguishable |

## Offline / independence

| Check | Result |
| --- | --- |
| Production build SW | Generated in `frontend/dist` (FINAL_SPRINT_005 build) |
| Backend independence | Local Skill Cards / practice do not require backend (skill HTTP 501) |

## Automated regression (FINAL_SPRINT_005)

| Suite | Result |
| --- | --- |
| Frontend Vitest | 62/62 |
| Backend Vitest | 10/10 |
| Firestore rules emulator | 12/12 |

## Limitations (do not overclaim)

- Synthetic fixtures are engineering labels, not real-world accuracy proof.
- Transient Gemini Nano failures can block consecutive vision assessments.
- Production Hosting App Check not verified in this sprint.
- Previously exposed debug token still needs human rotation.
