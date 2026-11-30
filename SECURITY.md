# Security Policy

## Supported versions

The hackathon foundation (`0.1.x`) is under active development.

## Reporting a vulnerability

Email the maintainers privately. Do not open a public issue for security-sensitive reports.

## Security invariants

- Firebase ID tokens and App Check tokens are required for privileged backend writes.
- User IDs in request bodies are never trusted for authorization.
- Firebase Admin bypasses Firestore rules; backend authorization is mandatory.
- Private practice photographs never leave the device automatically.
- Secrets are never embedded in `VITE_*` variables beyond public Firebase web config.
- Backend binds to `127.0.0.1` by default in development.

## Out of scope for Phase 0/1

- Production App Check attestation provider rollout
- Full moderation pipeline
- Paid Cloud Run provisioning
