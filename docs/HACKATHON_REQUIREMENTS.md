# Hackathon Requirements Mapping

Competition: Google #BuildHybridAI 2026  
Deadline noted by team: November 30, 2026, 5:00 PM Colombia time

## Judging criteria coverage

1. **Technological Implementation** — Firebase AI Logic hybrid modes, App Check-ready client, independent backend verification
2. **Design** — original editorial visual identity, usable product shell, diagnostics-first feasibility UX
3. **Potential Impact** — crafts, heritage, vocational skills, generational knowledge transfer
4. **Quality of the Idea** — contrastive Skill Cards + private on-device evaluation

## Required integrations

| Requirement | Status |
| --- | --- |
| Firebase AI Logic hybrid inference in web client | Implemented in code; runtime blocked until credentials/hardware |
| Inference modes ONLY_ON_DEVICE / PREFER_ON_DEVICE / ONLY_IN_CLOUD / PREFER_IN_CLOUD | Implemented |
| App Check integration path | Implemented (site key + debug token setup documented) |
| No mandatory backend for local AI | Implemented |
| Gemini Developer API (not Vertex for MVP) | Documented + coded via `GoogleAIBackend` |

Official references:

- https://firebasehybridaihackathon.devpost.com/
- https://firebase.google.com/docs/ai-logic/hybrid/web/get-started
