# Privacy Model

## Classifications

### PRIVATE_LOCAL_ONLY

Examples: practice photographs, unpublished expert media, sensitive annotations, contrastive analysis of private photos.

- Inference mode: `ONLY_ON_DEVICE`
- No automatic cloud fallback
- Never queued for synchronization
- Never uploaded to backend/Firestore/Storage/analytics
- Master Studio expert photos stored as IndexedDB private blobs (`neverSync: true`)

### APPROVED_FOR_CLOUD

Examples: expert-reviewed structured observations explicitly approved for remote processing.

- Inference mode: `ONLY_IN_CLOUD`
- UI must show the exact structured payload before approval
- Consent record binds draft id, content version, and content fingerprint
- Content changes invalidate prior consent (enforced in `services/master/consent.ts` and `synthesis.ts`)
- Photographs must not be included in cloud synthesis payloads

### PUBLIC

Examples: public explanations, non-sensitive synthesis prompts.

- Default: `PREFER_ON_DEVICE`
- Advanced synthesis may use `PREFER_IN_CLOUD` where appropriate

## Enforcement point

Privacy is enforced in:

- `frontend/src/services/inference/policy.ts`
- `frontend/src/services/inference/engine.ts`
- `frontend/src/services/master/consent.ts`
- `frontend/src/services/master/synthesis.ts`

UI indicators alone are insufficient.

## Actual source recording

Use SDK `response.inferenceSource` when present. Product telemetry stores:

- `ON_DEVICE`
- `IN_CLOUD`
- `UNKNOWN`
- `MOCK` (tests/fixtures only)

Never assume actual source solely from requested mode. Do not store raw private prompts or photographs in operational logs.
