# Devpost submission draft — TOT

**Live app:** https://tot-ai-44de9.web.app · **Repo:** https://github.com/DOVRC/TOT

Claims marked ⚠ still need human confirmation (debug-token rotation, demo video) before final Devpost submit. See `docs/HUMAN_HANDOFF.md`. Do **not** submit Devpost from this automation pass.

## Inspiration

Expert skill disappears when people leave. Checklists and videos preserve information; they rarely preserve the *judgment* of whether a technique was performed correctly. We wanted a product that keeps private practice on-device while still using cloud AI only after explicit human approval.

## What it does

TOT (Transfer of Techniques) helps experts turn correct vs incorrect examples into portable **Skill Cards**, then lets apprentices practice with private photographs assessed on-device. Judges can open **https://tot-ai-44de9.web.app** and start from **Try TOT** without creating an account.

## How we built it

- Independent `frontend/` (React, Vite, Firebase AI Logic, Dexie PWA) and `backend/` (Fastify).
- Firebase AI Logic hybrid modes: private visuals `ONLY_ON_DEVICE`; cloud synthesis `ONLY_IN_CLOUD` after consent; Ask TOT `PREFER_ON_DEVICE` on public text.
- Firestore client publication with allowlisted fields, atomic `writeBatch` + `getAfter` rules (emulator-tested).
- Resilience: `MANUALLY_AUTHORED` Skill Cards when cloud synthesis is blocked.

## Challenges we ran into

- App Check 403 on cloud Vertex/AI Logic calls from ephemeral / Cursor browsers (developer Chrome works).
- Gemini Nano structured-output shape variance and transient `kErrorUnknown` on consecutive vision calls.
- Evidence-first assessment reduced false accepts but needed calibration for correct-example acceptance.
- Batched first publish required `getAfter`/`existsAfter` in security rules.

## Accomplishments that we're proud of

- End-to-end private Apprentice assessment without cloud fallback.
- Consented Master Studio cloud Skill Card synthesis + Firestore Community publish/download.
- Clear privacy classification table enforced in product code.
- 84 automated tests across frontend (62), backend (10), and Firestore rules emulator (12).
- Judge-ready **Try TOT** path and honest limitation labeling.

## What we learned

Hybrid inference is most valuable when privacy policy is a product feature, not a footnote. Separating local IndexedDB assets from remote metadata prevents accidental photo uploads.

## What's next for TOT

- Rotate any previously exposed App Check **localhost debug** token in Console ⚠
- Record and upload demo video ⚠
- Improve on-device assessment accuracy on real photographs without raising false accepts
- Optional multi-platform (Android/iOS) after Web/Chrome submission

## Built with

Firebase AI Logic, Firebase App Check, Firebase Auth (optional), Cloud Firestore, React, Vite, TypeScript, Dexie, Fastify, Zod, Vitest, PWA/Workbox, Apache 2.0

## Technical architecture

See README Mermaid diagram and `docs/PROJECT_STATUS.md` inference inventory.

## Responsible AI and privacy

- Private practice/expert photos: `PRIVATE_LOCAL_ONLY` / `ONLY_ON_DEVICE` / `neverSync`.
- Cloud synthesis requires explicit consent and excludes photographs.
- Assessment results are assistive, not certified accuracy guarantees.
- Unfinished backend skill APIs return **501** instead of fabricated data.
