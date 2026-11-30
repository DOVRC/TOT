# Final competitive sprint report — TOT

**Sprint window:** 2026-11-30 13:48 → stop by 15:30 America/Bogota (≤120 min)  
**Live app:** https://tot-ai-44de9.web.app  
**GitHub:** https://github.com/DOVRC/TOT  
**License:** Apache-2.0  

## Production releases

| Surface | Status |
| --- | --- |
| Firebase Hosting | Deployed competitive build with Evidence Passport accuracy labels |
| Firestore rules | Nested-card allowlist deployed after emulator **16/16** |
| App Check | Production reCAPTCHA Enterprise; localhost debug token **revoked** |

## Implemented differentiators

- Contrastive Master Studio → consent-gated cloud Skill Card synthesis (Firebase AI Logic)
- Private ONLY_ON_DEVICE apprentice visual assessment
- Shared Skill Card validation + SHA-256 integrity (corruption detection, not signatures)
- Skill Quality Gate (PASS / WARNING / FAIL / NOT_VERIFIED)
- Evidence Passport with honest recalculated vs recorded digest labeling
- Adaptive criterion progression + guided capture (local IndexedDB)
- Fastify public reads + `POST /api/v1/skills/validate` (frontend independent)
- Community Library discovery without private photo sync

## Tests (last full local run)

- Frontend: **76** passed
- Backend: **16** passed  
- Firestore rules: **16** passed

## Runtime verification

- Hybrid A/B/C on developer Chrome Hosting: **PASSED**
- Passport accuracy after SW clear: **PASSED** (recalculated digest = present/NOT_VERIFIED; expert = not applicable)
- Nano-less PREFER_ON_DEVICE cloud fallback: **LIMITED**

## Remaining human work

1. Record ≤3 min demo (`docs/submission/VIDEO_SCRIPT.md`)
2. Upload YouTube + submit Devpost (`docs/submission/DEVPOST.md`)
3. Attach `TOT_SUBMISSION_READY/01_THUMBNAIL/TOT-COVER.png` and gallery screenshots

## Deferred / out of scope

- Skill dependency graph (time)
- Paid Blaze / Admin ADC catalog completeness
- Independent expert accreditation claims (intentionally never claimed)
