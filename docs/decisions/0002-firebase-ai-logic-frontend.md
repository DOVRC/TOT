# ADR 0002 — Firebase AI Logic in the frontend

## Status

Accepted

## Context

#BuildHybridAI requires real Firebase AI Logic hybrid inference. On-device Gemini Nano is a browser/device capability.

## Decision

All generative inference uses the Firebase Web SDK (`firebase/ai`) in the frontend with `GoogleAIBackend`, `getGenerativeModel`, and `InferenceMode`. The backend does not hold a Gemini API key and does not proxy local inference.

## Consequences

- Stronger privacy boundary for private photos
- App Check becomes critical for cloud quota protection
- Diagnostics must label BLOCKED states when credentials/hardware are missing
