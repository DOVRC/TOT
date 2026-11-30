# Domain architecture inventory — COMPETITIVE_001

Snapshot of existing TOT domain surfaces before P0 consolidation. No new validators invented here.

## Frontend domain (`frontend/src/domain`)

| Artifact | Role |
| --- | --- |
| `schemas.ts` | Zod schemas: Skill Card, draft, observations, criteria, consent, practice attempts/feedback, inference modes/sources, classifications |
| `fixtures/*` | Labeled demo Skill Cards (e.g. precision diagonal fold) |

Notable schema facts:

- `skillSchema.schemaVersion` literal `1`; `contentVersion` positive int.
- Acceptance criteria carry `sourceObservationIds`, capture guidance fields, `expertApproved`.
- Practice attempts are local-only (`synced: false`); feedback operation `apprentice.private_criterion_assessment`.

## Master Studio services (`frontend/src/services/master`)

| Module | Role |
| --- | --- |
| `consent.ts` / `publication-consent.ts` | Consent records + SHA-256 content fingerprints for approved payloads |
| `ids.ts` | `sha256Hex` helper (Web Crypto) |
| Synthesis / draft stores | Local IndexedDB drafts; cloud synthesis only after consent |

Integrity hashing exists for **consent fingerprints**, not yet a full Skill Card content passport.

## Firestore publication (`frontend/src/services/firestore`)

| Module | Role |
| --- | --- |
| `sanitize-skill.ts` | Explicit allowlists for skill/step/example/criterion keys; strips private asset refs |
| `skills-repository.ts` | Client publish / list / version helpers |

Authoritative **write** path for public skills remains the authenticated Firestore client.

## Backend (`backend/src`)

| Module | Role |
| --- | --- |
| `controllers/skills-controller.ts` | Explicit **501** for skill CRUD/list/versions/publish |
| `domain/skill.ts`, `schemas/` | Backend domain types/contracts |
| Repositories | Present; HTTP surface intentionally unfinished |

Product must remain usable with Fastify offline.

## Contracts

- `contracts/openapi.yaml` — HTTP contract source of truth.
- `contracts/schemas/` — shared schema notes; OpenAPI remains canonical for HTTP.

## Privacy boundaries (immutable)

| Classification | Inference | Sync |
| --- | --- | --- |
| `PRIVATE_LOCAL_ONLY` | `ONLY_ON_DEVICE` | No upload of private photos / practice history |
| `APPROVED_FOR_CLOUD` | Cloud after explicit consent | Structured approved text only |
| `PUBLIC` | Hybrid as appropriate | Sanitized Skill Card fields only |

## Gaps identified for later iterations

1. No consolidated Skill Quality Gate report (PASS/WARNING/FAIL/NOT_VERIFIED).
2. No canonical Skill Card integrity hash covering immutable content + parent lineage.
3. Firestore rules allow nested `card` object — nested unexpected private fields need adversarial emulator coverage.
4. Fastify validate/read APIs still 501.
5. Evidence Passport UI not present.
6. Adaptive criterion progression engine not consolidated as a first-class module.
7. Production Community Library may be empty without a disposable public Skill Card.

## Compatibility

Any new validation/integrity must accept schemaVersion 1 Skill Cards and existing portable exports without destructive migrations.
