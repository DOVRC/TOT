# Devpost submission draft — TOT

**Live app:** https://tot-ai-44de9.web.app · **Repo:** https://github.com/DOVRC/TOT  
**YouTube demo URL:** _[PLACEHOLDER — human uploads video]_

Do **not** submit Devpost from this automation pass. See `docs/HUMAN_HANDOFF.md`.

## Project title

TOT — Transfer of Techniques

## Tagline

Don't just preserve knowledge. Preserve the ability to do.

## Inspiration

Expert skill disappears when people leave. Checklists and videos preserve information; they rarely preserve the *judgment* of whether a technique was performed correctly. We wanted a product that keeps private practice on-device while still using cloud AI only after explicit human approval — an evidence-driven transfer loop, not a generic tutor or chatbot.

## What it does

TOT (Transfer of Techniques) helps experts turn correct vs incorrect examples into portable **Skill Cards**, then lets apprentices practice with private photographs assessed on-device with criterion-level adaptive progression.

Judges can open **https://tot-ai-44de9.web.app** and start from **Try TOT** without creating an account.

Core loop:

Expert demonstration → contrastive evidence → author review → consent-gated cloud synthesis → Skill Card (+ Evidence Passport / Quality Gate) → optional Community publish → private on-device apprentice assessment → guided capture + adaptive practice focus.

## How we built it

- Independent `frontend/` (React, Vite, Firebase AI Logic, Dexie PWA) and `backend/` (Fastify). Frontend works when Fastify is offline.
- Firebase AI Logic hybrid modes: private visuals `ONLY_ON_DEVICE`; cloud synthesis `ONLY_IN_CLOUD` after consent; Ask TOT `PREFER_ON_DEVICE` on public text.
- Skill integrity (SHA-256 canonical content hash — not a signature), Skill Quality Gate, Evidence Passport.
- Adaptive Learning Engine over private IndexedDB attempt history (never uploads learner photos).
- Firestore client publication with allowlisted fields (including nested card allowlists prepared for release), atomic `writeBatch` + `getAfter` rules.
- Optional Fastify `POST /api/v1/skills/validate` + bounded public reads; HTTP skill writes remain retired (501).
- Resilience: `MANUALLY_AUTHORED` Skill Cards when cloud synthesis is unavailable.

## Challenges we ran into

- App Check 403 on cloud Vertex/AI Logic calls from ephemeral / Cursor browsers (developer Chrome with production Hosting works).
- Gemini Nano structured-output shape variance and transient errors on consecutive vision calls.
- Evidence-first assessment reduced false accepts but needed calibration for correct-example acceptance.
- Batched first publish required `getAfter`/`existsAfter` in security rules.
- Nested Firestore card validation is bounded by rules language limits — free-text privacy inside allowed strings cannot be fully proven by rules alone.

## Accomplishments that we're proud of

- End-to-end private Apprentice assessment without cloud fallback.
- Consented Master Studio cloud Skill Card synthesis + Firestore Community publish/download.
- Evidence Passport + Quality Gate + adaptive criterion progression with honest NOT_VERIFIED states.
- Clear privacy classification table enforced in product code.
- Automated tests: frontend (baseline 62 + adaptive suite), backend 16, Firestore rules emulator 16 (local branch; production rules deploy pending release review).
- Judge-ready **Try TOT** path and honest limitation labeling.

## What we learned

Hybrid inference is most valuable when privacy policy is a product feature, not a footnote. Separating local IndexedDB assets from remote metadata prevents accidental photo uploads. Structural validation is not real-world certification — TOT labels that distinction explicitly.

## What's next for TOT

- Record and upload the ≤3-minute demo video ⚠ (human)
- Final Devpost submit ⚠ (human)
- Deploy reviewed Firestore nested-card rules after emulator + supervisor release gate
- Improve on-device assessment accuracy on real photographs without raising false accepts
- Optional multi-platform (Android/iOS) after Web/Chrome submission

## Built with

Firebase AI Logic, Firebase App Check (reCAPTCHA Enterprise), Firebase Auth, Cloud Firestore, Firebase Hosting, React, Vite, TypeScript, Dexie, Fastify, Zod, Vitest, PWA/Workbox, Apache 2.0

## Development tools disclosure

Development used Cursor Agent and ChatGPT as collaborating assistants under explicit developer authorization. Product AI inference uses Firebase AI Logic only (no alternative model APIs).

## Technical architecture

See README Mermaid diagram, `docs/ARCHITECTURE.md`, and `docs/PROJECT_STATUS.md`.

## Responsible AI and privacy

- Private practice/expert photos: `PRIVATE_LOCAL_ONLY` / `ONLY_ON_DEVICE` / `neverSync`.
- Cloud synthesis requires explicit consent and excludes photographs.
- Assessment results and Quality Gate PASS states are assistive / structural — not certified accuracy or independent expert validation.
- Previously exposed localhost App Check debug token: **developer-confirmed revoked** — do not recreate.
