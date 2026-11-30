# Contributing to TOT

## Principles

1. Preserve independent frontend/backend boundaries.
2. Prefer small, testable vertical slices.
3. Never invent Firebase APIs or fabricated inference results.
4. Keep private media on-device.
5. Document blockers honestly in `docs/PROJECT_STATUS.md`.

## Setup

1. Run `setup.bat` on Windows, or install dependencies separately:

```bash
cd frontend && npm ci
cd ../backend && npm ci
```

2. Copy env templates only if `.env.local` does not already exist.
3. Follow `docs/FIREBASE_SETUP.md` for console configuration.

## Development workflow

- Frontend: `cd frontend && npm run dev`
- Backend: `cd backend && npm run dev`
- Before opening a PR: lint, typecheck, test, and build in the app you changed.

## Pull requests

- Keep frontend and backend changes independently reviewable when possible.
- Update contracts when HTTP shapes change.
- Update tests for behavior changes.
- Do not include secrets or personal photographs.
