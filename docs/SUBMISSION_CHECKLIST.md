# #BuildHybridAI 2026 — Submission checklist (TOT)

Official page: https://firebasehybridaihackathon.devpost.com/  
Deadline (official): **Mon Nov 30, 2026 @ 2:00 PM PT** (= **5:00 PM EST**).  
Local overnight coding budget (supervisor): ends **2026-11-30 08:37 America/Bogota** — distinct from Devpost deadline; do not conflate.

Platform category: **Web / Chrome** (Gemini Nano via Firebase AI Logic).

## Required artifacts

| Item | Status | Notes |
| --- | --- | --- |
| Working GenAI app using Firebase AI Logic for AI inference | READY (code) | Hybrid modes used; private visuals `ONLY_ON_DEVICE` |
| App Check enabled | PARTIAL | Configured; localhost cloud path BLOCKED by App Check 403 until debug token registered |
| Public GitHub/GitLab repo | HUMAN | Must be public before Devpost submit; do not push secrets |
| Open-source license at repo root | READY | `LICENSE` Apache 2.0 |
| English text description | IN PROGRESS | See `docs/submission/DEVPOST.md` |
| Demo video ≤3 min (YouTube, English or subtitles) | HUMAN | Script: `docs/submission/VIDEO_SCRIPT.md` |
| Hosted project URL (encouraged) | PARTIAL | https://tot-ai-44de9.web.app — redeploy only with authorization |
| Select Web/Chrome platform on Devpost | HUMAN | |

## Judging criteria mapping

| Criterion | TOT evidence |
| --- | --- |
| Technological Implementation | Firebase AI Logic hybrid modes; privacy routing; Firestore rules emulator; independent FE/BE |
| Design | Master Studio + Apprentice + Try TOT demo path; ivory/obsidian/gold identity |
| Potential Impact | Preserve practical skill transfer when experts leave; private on-device practice |
| Quality of the Idea | Contrastive capture → Skill Cards → criterion assessment (not generic chatbot tutoring) |

## Do not claim until verified

- Cloud Skill Card synthesis success (App Check 403)
- Production-deployed Firestore rules
- Live Community Library against production data
- Assessment accuracy on real photographs (synthetic/fixture evidence only)

## Secrets

Never commit `.env.local`, App Check debug tokens, or service-account JSON.
