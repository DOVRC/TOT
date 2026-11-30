# API Contract

Canonical OpenAPI document: `contracts/openapi.yaml`

## Implemented now

- `GET /health/live`
- `GET /health/ready`
- `GET /api/v1/status`

## Contracted but pending (501)

- `GET /api/v1/skills`
- `GET /api/v1/skills/:id`
- `POST /api/v1/skills` (Auth + App Check)
- `PATCH /api/v1/skills/:id` (Auth + App Check)
- `POST /api/v1/skills/:id/publish` (Auth + App Check)
- `GET /api/v1/skills/:id/versions`

## Compatibility rule

Frontend and backend may deploy independently. Additive optional fields are preferred. Breaking changes require a version bump and dual documentation update.
