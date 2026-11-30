# Final competitive sprint report — TOT

**Sprint window:** 2026-11-30 13:48–15:30 America/Bogota (reserve from 15:10)  
**Final production commit:** `f556b5c` on `main`  
**Live:** https://tot-ai-44de9.web.app  
**GitHub:** https://github.com/DOVRC/TOT  
**Previous Hosting rollback point:** `1267e0b`

## Release actions completed

| Action | Result |
| --- | --- |
| Merge `feature/final-competitive-release` → `main` | Fast-forward to `f556b5c` |
| Push `origin/main` | Done |
| `firebase deploy --only hosting --project tot-ai-44de9` | Success (18 files) |
| Production SPA routes HTTP | 200 (`/`, `/apprentice`, `/community`, `/master-studio`, `/diagnostics`, `/library`) |
| Production Overview smoke (agent browser) | Try TOT + Community nav + updated product scope visible |
| Firestore rules deploy | **Not deployed** (emulator 16/16; await optional follow-up) |

## Shipped product capabilities

- Shared Skill validation + SHA-256 integrity + Skill Quality Gate  
- Evidence Passport (Skill Card viewer + Community public surface)  
- Adaptive learning + guided evidence capture (IndexedDB)  
- Fastify `GET /skills*`, `POST /skills/validate`; writes remain 501  
- Nested Firestore card allowlist rules in repo (local/emulator only until approved)  
- Hybrid diagnostics verified on Chrome: IN_CLOUD + ON_DEVICE  

## Tests

- Frontend: **76** passed  
- Backend: **16** passed  
- Firestore rules emulator: **16** passed  

## Submission assets

- `docs/submission/DEVPOST.md`, `VIDEO_SCRIPT.md`, `DEMO_RUNBOOK.md`, `JUDGE_GUIDE.md`, `TECHNICAL_EVIDENCE.md`, `SCREENSHOTS.md`, `FINAL_SUBMISSION_CHECKLIST.md`  
- Thumbnail draft: `docs/submission/assets/tot-devpost-thumbnail.jpg`  
- Human handoff: `docs/HUMAN_HANDOFF.md`  

## Remaining human-only work

1. Record ≤3 min English demo (`VIDEO_SCRIPT.md`)  
2. Upload YouTube URL into Devpost  
3. Paste Devpost story + submit before 17:00 America/Bogota  

## Known limitations

- Nano-less Ask TOT cloud fallback still **LIMITED** (not verified on separate browser)  
- Production Firestore rules still baseline (nested hardening not live)  
- Fastify Admin catalog may return explicit **503** without ADC  
- PWA service worker can stale-cache; hard refresh / unregister if needed after deploy  
