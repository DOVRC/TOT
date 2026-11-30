# TOT — Transfer of Techniques

**Don't just preserve knowledge. Preserve the ability to do.**

TOT is a hybrid AI web product for capturing, validating, transferring, and privately assessing practical human skills. Built for Google's **[#BuildHybridAI 2026](https://firebasehybridaihackathon.devpost.com/)** using **Firebase AI Logic** on Chrome (Gemini Nano on-device + cloud modes).

Team: **Daniel Ossa Velásquez** and **Yulian Bedoya** · License: **Apache 2.0** (`LICENSE`)

## Live demo

**https://tot-ai-44de9.web.app**

Classic Firebase Hosting (Spark). Public repository: https://github.com/DOVRC/TOT · Firebase project: `tot-ai-44de9`

## Problem

Organizations lose procedural skill when experts leave. Documents and videos describe *what* was done; they rarely encode *how to know it was done well*. Generic tutors also risk uploading private practice photographs to the cloud.

## What TOT does

1. **Master Studio** — Experts capture correct vs incorrect examples, run **on-device** contrastive analysis, approve observations, optionally authorize cloud Skill Card synthesis, or finalize a **`MANUALLY_AUTHORED`** card when cloud is unavailable.
2. **Skill Cards** — Portable, human-approved criteria and steps (local IndexedDB + optional Firestore metadata publish).
3. **Apprentice Mode** — Learners practice with **private** photographs assessed **ONLY_ON_DEVICE** (no cloud fallback). **Ask TOT** clarifies approved public text with `PREFER_ON_DEVICE`.
4. **Try TOT** — No-account demo from the Overview page into a labeled fixture Skill Card.

TOT does **not** train or fine-tune models. It runs contextual inference over human-approved examples.

## Hybrid AI architecture

```mermaid
flowchart LR
  subgraph device [Browser / Chrome]
    MS[Master Studio private photos]
    AP[Apprentice practice photos]
    ASK[Ask TOT public text]
    Nano[Gemini Nano via Firebase AI Logic]
    IDB[(IndexedDB neverSync)]
  end
  subgraph cloud [Firebase]
    AI[Firebase AI Logic cloud]
    FS[(Firestore metadata)]
    AC[App Check]
  end
  MS -->|ONLY_ON_DEVICE| Nano
  AP -->|ONLY_ON_DEVICE| Nano
  ASK -->|PREFER_ON_DEVICE| Nano
  ASK -.->|policy allows public text only; cloud not runtime-verified| AI
  MS -->|consent + App Check| AI
  FS --- AC
  MS --> IDB
  AP --> IDB
```

| Operation | Classification | Mode |
| --- | --- | --- |
| Expert example / contrastive analysis | `PRIVATE_LOCAL_ONLY` | `ONLY_ON_DEVICE` |
| Cloud Skill Card synthesis | `APPROVED_FOR_CLOUD` | `ONLY_IN_CLOUD` (consent; currently App Check blocked) |
| Apprentice criterion assessment | `PRIVATE_LOCAL_ONLY` | `ONLY_ON_DEVICE` |
| Ask TOT explanation | `PUBLIC` | `PREFER_ON_DEVICE` |

Private photographs never enter the sync queue (`neverSync: true`).

## Repository layout

| Path | Role |
| --- | --- |
| `frontend/` | React + Vite + Firebase Web SDK + Dexie PWA — independently runnable |
| `backend/` | Fastify + Firebase Admin — optional; skill HTTP routes intentionally `501` |
| `contracts/` | OpenAPI / shared schemas |
| `firebase/` | Firestore rules + emulator unit tests |
| `docs/` | Status, submission, architecture |

No root npm workspace couples the apps.

## Quick start (Windows)

1. Node.js 20+ (22 LTS recommended).
2. Run `setup.bat`, then configure `frontend/.env.local` / `backend/.env.local` (see `docs/FIREBASE_SETUP.md`). Never commit secrets.
3. Run `start.bat`, or:

```bat
cd frontend && npm run dev
cd backend && npm run dev
```

- Frontend: http://127.0.0.1:5173  
- Backend: http://127.0.0.1:8000  

Judge path: Overview → **Try TOT — private practice demo**.

## Judge testing instructions

1. Chrome with Gemini Nano / Prompt API available when testing on-device inference.
2. Open Overview → Try TOT (fixture Skill Card; no account).
3. Review acceptance criteria → upload a practice JPEG/PNG → observe on-device assessment metadata (or use Manual practice mode).
4. Optional: Ask TOT suggestion chips (public text only).
5. Master Studio: create draft → examples → on-device analysis → if cloud synthesis fails, use **Finalize Skill Card manually (MANUALLY_AUTHORED)**.
6. Stop the backend; local drafts and Apprentice should still work.

## Evaluation methodology

- Automated: `frontend` / `backend` Vitest + Firestore rules emulator (`firebase emulators:exec --only firestore "npm --prefix firebase test"`).
- Runtime: recorded in `docs/PROJECT_STATUS.md` with evidence labels (`RUNTIME_VERIFIED`, `AUTOMATED_TEST_VERIFIED`, `IMPLEMENTED_UNVERIFIED`, `BLOCKED`).

## Known limitations

- Localhost cloud AI may return App Check **403** until a DEV debug token is registered (human). Production Hosting uses reCAPTCHA Enterprise.
- Assessment quality on real origami photos is not certified; synthetic/fixture results only.
- Community Library may be empty until a signed-in expert publishes Skill Card metadata.

## Submission docs

- `docs/SUBMISSION_CHECKLIST.md`
- `docs/submission/DEVPOST.md`
- `docs/submission/VIDEO_SCRIPT.md`
- `docs/PROJECT_STATUS.md`

## License

Apache License 2.0 — see `LICENSE`.
