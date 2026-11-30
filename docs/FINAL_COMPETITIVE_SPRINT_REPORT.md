# Final competitive sprint report — TOT

**Sprint window:** 2026-11-30 13:48–15:30 America/Bogota (reserve from 15:10)  
**Branch:** `feature/final-competitive-release`  
**Latest candidate commit:** see git HEAD at handoff  
**Production Hosting (until release deploy):** `1267e0b` @ https://tot-ai-44de9.web.app  
**GitHub:** https://github.com/DOVRC/TOT

## Implemented on candidate branch

| Feature | Status |
| --- | --- |
| Shared Skill validation + SHA-256 integrity | Done |
| Skill Quality Gate (PASS/WARNING/FAIL/NOT_VERIFIED) | Done |
| Evidence Passport (viewer + Community public surface) | Done |
| Nested Firestore card allowlist rules | Emulator 16/16; **not deployed** |
| Fastify GET skills / validate; writes 501 | Done (Admin catalog may 503) |
| Adaptive learning + guided capture | Done (IndexedDB) |
| Hybrid diagnostics A/B/C on production Chrome | PASSED IN_CLOUD / ON_DEVICE |
| Submission pack | `docs/submission/*` + HUMAN_HANDOFF |

## Tests (candidate)

- Frontend: **76** passed  
- Backend: **16** passed  
- Firestore rules emulator: **16** passed  

## Local preview verified (SW cleared)

`http://127.0.0.1:4173/` — Overview (Try TOT + Community nav + updated scope), Apprentice fixture with Evidence Passport + Adaptive progression + guided capture.

## Not done / deferred

- Nano-less Ask TOT cloud fallback (LIMITED)  
- Firestore rules production deploy (await supervisor)  
- Merge/deploy of feature branch (await supervisor)  
- Human: demo video + Devpost submit  

## Competitive differentiation (honest)

TOT preserves the **ability to perform** a technique via contrastive evidence → author-reviewed Skill Cards → consent-gated synthesis → integrity/passport → private on-device assessment → criterion-level adaptive practice — not a generic chatbot or classifier.
