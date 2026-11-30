# AGENTS.md — TOT

TOT (Transfer of Techniques) is a hybrid AI platform for capturing, preserving, transferring, and evaluating practical human knowledge.

## Non-negotiable architecture

1. Independent `frontend/` and `backend/` applications.
2. Separate package manifests, lockfiles, node_modules, env files, tests, builds, and deployments.
3. No root package-manager workspace coupling.
4. HTTP contracts only between apps (`contracts/openapi.yaml`).
5. Frontend remains usable when the backend is down.
6. Firebase AI Logic hybrid inference lives in the frontend.
7. Backend never becomes a mandatory proxy for local AI or private images.

## Privacy

| Classification | Inference mode | Rule |
| --- | --- | --- |
| `PRIVATE_LOCAL_ONLY` | `ONLY_ON_DEVICE` | No cloud fallback. No upload. |
| `APPROVED_FOR_CLOUD` | `ONLY_IN_CLOUD` | Explicit human approval first. |
| `PUBLIC` | Prefer hybrid modes as appropriate | Still declare classification. |

Record actual inference source from SDK metadata (`response.inferenceSource`). Never invent success.

## Agent operating rules

- Verify Firebase SDK methods against the installed version before coding.
- Do not copy previous repositories, brands, or assets.
- Do not enable billing or provision paid infrastructure without authorization.
- Do not commit secrets.
- Do not weaken auth/App Check to make tests pass.
- Unfinished endpoints return `501`, not fake data.
- Update `docs/PROJECT_STATUS.md` after each development phase.
- Prefer competitive product progress over speculative microservices.

## Local commands

```bat
setup.bat
start.bat
```

```bash
cd frontend && npm run dev
cd backend && npm run dev
```

`setup.bat` / `start.bat` must keep working without Firebase CLI authentication.

## Firebase project

- Project ID: `tot-ai-44de9`
- Hosting URL: https://tot-ai-44de9.web.app
- Do not run `firebase deploy` or upgrade billing without explicit authorization.
- Preserve `.firebaserc`, `firebase.json`, and restrictive Firestore rules.

## Current phase focus

Phase 2 Master Studio is complete at code level. Next: **Phase 3 — Apprentice Mode assessment**.
Preserve privacy boundaries, independent apps, and Firebase AI Logic on the frontend.
Chrome end-to-end Master Studio validation remains a developer checklist item.
