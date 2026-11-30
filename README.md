# TOT — Transfer of Techniques

**Don't just preserve knowledge. Preserve the ability to do.**  
Secondary tagline: *Knowledge beyond words.*

TOT is a hybrid AI web application for Google's **#BuildHybridAI 2026** hackathon. Experts capture correct and incorrect examples of a practical skill. AI helps structure observations into a portable Skill Card. Apprentices practice privately with on-device visual feedback.

Team: **Daniel Ossa Velásquez** and **Yulian Bedoya**  
License: **Apache 2.0**

## Why TOT is different

- Contrastive learning from correct vs incorrect examples
- Expert-approved acceptance criteria
- Hybrid local + cloud intelligence through Firebase AI Logic
- Private visual feedback that never auto-falls back to cloud
- Offline practice for downloaded skills
- Human ownership of knowledge

TOT does **not** fine-tune or train models in the MVP. It uses contextual inference over human-approved examples.

## Current product surface

- **AI Diagnostics** — hybrid feasibility tests (Phase 1)
- **Master Studio** — capture → contrast → review → consent → synthesize → save/export (Phase 2)
- **Skill Library** — local/imported Skill Cards (no Firestore sync yet)
- **Apprentice Mode** — Skill Card viewer (assessment arrives in Phase 3)

See `docs/PROJECT_STATUS.md` for verified vs pending runtime evidence.

## Architecture

This repository contains two independently runnable applications:

| App | Stack | Default URL |
| --- | --- | --- |
| `frontend/` | React, Vite, Tailwind, Firebase Web SDK, Dexie, PWA | http://127.0.0.1:5173 |
| `backend/` | Node.js, Fastify, Firebase Admin, Zod | http://127.0.0.1:8000 |

Shared versioned contracts live in `contracts/`. There is no coupled root workspace.

## Firebase project

- Project: **TOT AI** (`tot-ai-44de9`)
- Hosting URL: https://tot-ai-44de9.web.app
- Billing: Spark (free). Do not upgrade unless authorized.
- Local CLI default: `.firebaserc`

## Quick start (Windows)

1. Install Node.js 20+ (22 LTS recommended).
2. Double-click `setup.bat` (does not require Firebase CLI auth).
3. Confirm `frontend/.env.local` and `backend/.env.local` use project `tot-ai-44de9` (see `docs/FIREBASE_SETUP.md`).
4. Double-click `start.bat`.

Independent terminals:

```bat
cd frontend
npm run dev

cd backend
npm run dev
```

Optional Firebase CLI (for future deploys only):

```bat
npm install -g firebase-tools
firebase login
firebase use tot-ai-44de9
```

## Quality commands

Frontend and backend each support:

- `npm run dev`
- `npm run build`
- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run format:check`

Frontend additionally: `npm run test:e2e`

## Documentation

- [Product spec](docs/PRODUCT_SPEC.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Firebase setup](docs/FIREBASE_SETUP.md)
- [Privacy model](docs/PRIVACY_MODEL.md)
- [Hackathon requirements](docs/HACKATHON_REQUIREMENTS.md)
- [Project status](docs/PROJECT_STATUS.md)
- [Research inspiration](docs/RESEARCH_INSPIRATION.md)

## Security note

Never commit `.env.local`, service account JSON, App Check debug tokens, or private photographs.
