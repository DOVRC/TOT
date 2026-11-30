# Devpost submission draft — TOT

**Provisional.** Claims marked ⚠ require human confirmation (App Check unblock, rules deploy, video, public repo push) before final submit.

## Inspiration

Expert skill disappears when people leave. Checklists and videos preserve information; they rarely preserve the *judgment* of whether a technique was performed correctly. We wanted a product that keeps private practice on-device while still using cloud AI only after explicit human approval.

## What it does

TOT (Transfer of Techniques) helps experts turn correct vs incorrect examples into portable **Skill Cards**, then lets apprentices practice with private photographs assessed on-device. Judges can start from **Try TOT** without creating an account.

## How we built it

- Independent `frontend/` (React, Vite, Firebase AI Logic, Dexie PWA) and `backend/` (Fastify).
- Firebase AI Logic hybrid modes: private visuals `ONLY_ON_DEVICE`; cloud synthesis `ONLY_IN_CLOUD` after consent; Ask TOT `PREFER_ON_DEVICE` on public text.
- Firestore client publication with allowlisted fields, atomic `writeBatch` + `getAfter` rules (emulator-tested).
- Resilience: `MANUALLY_AUTHORED` Skill Cards when cloud synthesis is blocked.

## Challenges we ran into

- App Check 403 on cloud Vertex/AI Logic calls from localhost.
- Gemini Nano structured-output shape variance (coercion + stricter schemas).
- Evidence-first assessment reduced false accepts but over-abstained until overall-status calibration.
- Batched first publish required `getAfter`/`existsAfter` in security rules.

## Accomplishments that we're proud of

- End-to-end private Apprentice assessment without cloud fallback.
- Clear privacy classification table enforced in product code.
- 77 automated tests across frontend, backend, and Firestore rules emulator.
- Judge-ready **Try TOT** path and honest limitation labeling.

## What we learned

Hybrid inference is most valuable when privacy policy is a product feature, not a footnote. Separating local IndexedDB assets from remote metadata prevents accidental photo uploads.

## What's next for TOT

- Unblock App Check and complete cloud synthesis runtime verification ⚠
- Authorized Firestore rules deploy + Community Library smoke test ⚠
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
