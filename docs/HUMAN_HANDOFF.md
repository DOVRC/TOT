# Human handoff — TOT competitive sprint

**Live app:** https://tot-ai-44de9.web.app  
**GitHub:** https://github.com/DOVRC/TOT  
**Production Hosting:** competitive release (passport accuracy hotfix live; unregister PWA SW once if Overview/Passport looks stale)  
**Firestore rules:** nested-card allowlist **deployed** 2026-11-30 after emulator 16/16  
**Rollback Hosting target if needed:** prior release `1267e0b`  
**Devpost cover:** `TOT_SUBMISSION_READY/01_THUMBNAIL/TOT-COVER.png` (1500×1000 PNG) and `docs/submission/assets/TOT-COVER.png`  
**Screenshots:** `TOT_SUBMISSION_READY/02_SCREENSHOTS/` (Chrome headless 1440×900 from production) + `docs/submission/assets/screenshots/`  
**Optional human QA:** authenticated disposable publish smoke after rules deploy (agent cannot complete Google MFA/login)

## What is ready for you

1. Record ≤3 min English demo — follow `docs/submission/VIDEO_SCRIPT.md` + `DEMO_RUNBOOK.md`.
2. Upload to YouTube; paste URL into Devpost.
3. Paste story from `docs/submission/DEVPOST.md`.
4. Use cover `TOT-COVER.png` and gallery screenshots from `TOT_SUBMISSION_READY/`.
5. Submit Devpost before 2026-11-30 17:00 America/Bogota.

## Engineering status (agent)

| Area | Status |
| --- | --- |
| Hybrid diagnostics A/B/C on production Chrome | PASSED (IN_CLOUD + ON_DEVICE) |
| Validation / integrity / Quality Gate | Implemented + unit tested |
| Evidence Passport | Distinguishes recalculated vs recorded digest; author vs expert |
| Adaptive learning + guided capture | Implemented locally (IndexedDB) |
| Fastify validate + public reads | Implemented; Admin catalog may 503 without ADC |
| Firestore nested-card rules | Emulator 16/16; **deployed to production** |
| App Check debug token | Revoked — do not recreate |
| Nano-less PREFER_ON_DEVICE cloud fallback | LIMITED (not fully verified in Nano-less profile) |

## Demo tip

If production still shows old Passport wording (“Content hash available”), unregister the service worker once (DevTools → Application → Service Workers → Unregister) and hard-reload.

## Do not

- Enable Blaze / billing
- Recreate App Check debug token
- Upload private practice images to cloud
- Fabricate inference sources or user metrics
