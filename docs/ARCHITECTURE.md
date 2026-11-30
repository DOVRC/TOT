# Architecture — TOT

## Overview

TOT uses a separated frontend/backend architecture inside one Git repository.

```
Browser (Chrome)
  ├─ React UI / PWA shell
  ├─ Master Studio workflow
  ├─ Dexie IndexedDB (skills, drafts, consent, private blobs, telemetry)
  ├─ Firebase Auth + App Check
  └─ Firebase AI Logic (on-device Gemini Nano + cloud Gemini)
        │
        │ versioned HTTPS JSON (optional for local drafts)
        ▼
Fastify backend (optional; frontend works offline without it)
  ├─ Auth + App Check verification on retired write routes
  ├─ Public skill reads + POST /api/v1/skills/validate
  ├─ HTTP skill writes retired (501); authoritative publish = Firestore client
  └─ Firestore Admin reads re-filter public+published only
```

## Why Firebase AI Logic is in the frontend

Hybrid on-device inference is a browser capability. Gemini Nano runs on the user's device through Chrome Prompt API integrations exposed by Firebase AI Logic. Routing local AI through our backend would break offline privacy guarantees and contradict hackathon requirements.

## Why a separate backend exists

Privileged publication, ownership checks, catalog synchronization, and moderation foundations require a trusted server with Firebase Admin verification. The backend is optional for local practice and Master Studio drafts.

## Failure isolation

Independent status dimensions:

- Browser connectivity
- Backend availability
- Firebase availability
- Local model availability
- Downloaded skill readiness

The UI must render even when Firebase credentials or backend services are missing.

## Key modules

### Frontend

- `services/firebase` — app/auth/app-check/AI initialization
- `services/inference` — policy, capability, adapter, engine, telemetry
- `services/master` — drafts, images, contrastive analysis, consent, synthesis, portable transfer
- `services/persistence` — Dexie schema (skills, drafts, consent, private blobs)
- `features/master-studio` — stage navigation, inference meta, Skill Card viewer
- `features/diagnostics` — Phase 1 feasibility vertical slice

### Backend

- `integrations/firebase` — Admin SDK bootstrap
- `middleware/auth` — ID token + App Check enforcement
- `routes/v1` — versioned API
- `repositories` — Firestore adapter + in-memory test adapter

## Master Studio privacy enforcement

- Private photographs → IndexedDB `neverSync: true`
- Visual inference → engine requires `PRIVATE_LOCAL_ONLY` → policy forces `ONLY_ON_DEVICE`
- Cloud synthesis → service asserts consent fingerprint + content version; payload excludes images
- Consent invalidates when approved content changes

## Portable Skill Card format

`tot-portable-skill` formatVersion `1` JSON package:

- `manifest`: skillId, schemaVersion, contentVersion, asset keys
- `skill`: validated Skill Card
- Default export excludes private photograph blobs
