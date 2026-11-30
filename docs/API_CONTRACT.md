# API Contract

Canonical OpenAPI document: `contracts/openapi.yaml`

## Implemented now

- `GET /health/live`
- `GET /health/ready`
- `GET /api/v1/status`
- `GET /api/v1/skills` — bounded public published summaries (empty when Admin unavailable)
- `GET /api/v1/skills/:id` — public published summary only
- `GET /api/v1/skills/:id/versions` — public version summaries only
- `POST /api/v1/skills/validate` — independent structural Skill Card validation (no persistence)

## Protected but retired (501 after Auth + App Check)

Authoritative writes remain the frontend Firestore client + security rules.

- `POST /api/v1/skills`
- `PATCH /api/v1/skills/:id`
- `POST /api/v1/skills/:id/publish`

## Classification

| Endpoint | Classification | Authoritative product path |
| --- | --- | --- |
| GET skills / :id / versions | Optional backend public read | Frontend Community Library (Firestore client) |
| POST validate | Optional independent validation | Frontend Quality Gate / local validators |
| POST/PATCH/publish | Retired HTTP writes | `publishSkillToFirestore` |

The frontend remains fully usable when the Fastify server is offline.

## Privacy

- Validation and public reads never accept private practice images or learner history.
- Admin SDK paths re-filter `visibility=public` and `publicationStatus=published`.
- Structural validation does not certify real-world technique correctness.

## Compatibility rule

Frontend and backend may deploy independently. Additive optional fields are preferred. Breaking changes require a version bump and dual documentation update.
