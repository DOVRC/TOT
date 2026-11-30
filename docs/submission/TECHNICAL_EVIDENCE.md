# Technical evidence — TOT

## Production Hosting (Chrome developer profile) — COMPETITIVE_006

Date: 2026-11-30 ~14:25–14:28 America/Bogota  
URL: https://tot-ai-44de9.web.app/diagnostics  
Local model status: **available** (Prompt API multimodal: available)  
Backend: **offline** (expected)

| Test | Mode | Result | Source | Latency |
| --- | --- | --- | --- | --- |
| A Cloud | ONLY_IN_CLOUD | **PASSED** | **IN_CLOUD** | 2616 ms |
| B Local | ONLY_ON_DEVICE | **PASSED** | **ON_DEVICE** | 13024 ms |
| C Hybrid | PREFER_ON_DEVICE | **PASSED** | **ON_DEVICE** | 15796 ms |

Output samples (honest): Test A returned a definition of tacit knowledge; Test B returned `local-ok`.

## Cursor IDE browser (localhost) — LIMITED

Date: 2026-11-30 ~14:24  
URL: http://127.0.0.1:5173/diagnostics  
Test A: **FAILED** — App Check blocked cloud inference (debug token revoked; expected).  
Local model: downloadable (not available in that browser profile).

## Integrity / Quality Gate (CODE/UNIT-VERIFIED)

`frontend/tests/unit/skill-integrity-quality.test.ts` — **5 passed** including controlled title tampering → integrity mismatch.

## Adaptive learning (CODE/UNIT-VERIFIED)

`frontend/tests/unit/adaptive-learning.test.ts` — **7 passed**.

## Backend / rules (CODE/UNIT-VERIFIED)

- Backend: **16 passed** (validate + public reads; GET /skills → **503** when Admin unavailable).  
- Firestore rules emulator: **16 passed** (nested card allowlist). **Not deployed** pending release review.

## Privacy

- Private photos: ONLY_ON_DEVICE / neverSync.  
- Debug token: developer-confirmed **revoked**.  
- Nano-less Ask TOT cloud fallback: **LIMITED** (not re-run this sprint; do not remove Nano from primary Chrome).
