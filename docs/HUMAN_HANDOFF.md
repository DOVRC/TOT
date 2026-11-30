# Human handoff — TOT competitive sprint

**Live app:** https://tot-ai-44de9.web.app  
**GitHub:** https://github.com/DOVRC/TOT  
**Production commit:** `f556b5c` on `main` (competitive release deployed)  
**Rollback Hosting target if needed:** prior release `1267e0b`  
**Devpost thumbnail draft:** `docs/submission/assets/tot-devpost-thumbnail.jpg` (resize to 1500×1000 if required)

## What is ready for you

1. Record ≤3 min English demo — follow `docs/submission/VIDEO_SCRIPT.md` + `DEMO_RUNBOOK.md`.
2. Upload to YouTube; paste URL into Devpost.
3. Paste story from `docs/submission/DEVPOST.md`.
4. Submit Devpost before 2026-11-30 17:00 America/Bogota.

## Engineering status (agent)

| Area | Status |
| --- | --- |
| Hybrid diagnostics A/B/C on production Chrome | PASSED (IN_CLOUD + ON_DEVICE) |
| Validation / integrity / Quality Gate | Implemented + unit tested |
| Evidence Passport | Skill viewer + Community Library (public surface) |
| Adaptive learning + guided capture | Implemented locally (IndexedDB) |
| Fastify validate + public reads | Implemented; Admin catalog may 503 without ADC |
| Firestore nested-card rules | Emulator 16/16; **not deployed** until supervisor OK |
| App Check debug token | Revoked — do not recreate |

## Local preview of feature branch

```bat
cd frontend
npm run build
npx vite preview --host 127.0.0.1 --port 4173
```

## Release (only after supervisor approval)

1. Merge `feature/final-competitive-release` → `main`
2. Deploy Hosting: `firebase deploy --only hosting` (authorized)
3. Optionally deploy rules after reviewing `docs/FIRESTORE_RULES_REVIEW.md`

## Do not

- Enable Blaze / billing
- Recreate App Check debug token
- Upload private practice images to cloud
- Fabricate inference sources or user metrics
