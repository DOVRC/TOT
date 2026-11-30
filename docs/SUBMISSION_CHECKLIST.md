# #BuildHybridAI 2026 — Submission checklist (TOT)

Official page: https://firebasehybridaihackathon.devpost.com/  
Deadline (official): **Mon Nov 30, 2026 @ 2:00 PM PT** (= **5:00 PM EST**).  
FINAL autonomous coding sprint (local): ended **2026-11-30 12:05 America/Bogota** — distinct from Devpost deadline; do not conflate.

Platform category: **Web / Chrome** (Gemini Nano via Firebase AI Logic).

## Required artifacts

| Item | Status | Notes |
| --- | --- | --- |
| Working GenAI app using Firebase AI Logic for AI inference | READY (code + runtime) | Hybrid modes verified; private visuals `ONLY_ON_DEVICE` |
| App Check enabled | READY locally / PENDING prod Hosting | Debug provider DEV-only; rotate exposed debug token before public demo |
| Public GitHub/GitLab repo | HUMAN | Must be public before Devpost submit; do not push secrets |
| Open-source license at repo root | READY | `LICENSE` Apache 2.0 |
| English text description | READY draft | `docs/submission/DEVPOST.md` |
| Demo video ≤3 min (YouTube, English or subtitles) | HUMAN | Script: `docs/submission/VIDEO_SCRIPT.md` |
| Hosted project URL (encouraged) | PARTIAL | https://tot-ai-44de9.web.app — redeploy only with authorization |
| Select Web/Chrome platform on Devpost | HUMAN | |

## Judging criteria mapping

| Criterion | TOT evidence |
| --- | --- |
| Technological Implementation | Firebase AI Logic hybrid modes; privacy routing; Firestore rules emulator 12/12; independent FE/BE |
| Design | Master Studio + Apprentice + Try TOT demo path; ivory/obsidian/gold identity |
| Potential Impact | Preserve practical skill transfer when experts leave; private on-device practice |
| Quality of the Idea | Contrastive capture → Skill Cards → criterion assessment (not generic chatbot tutoring) |

## Do not claim until verified

- Production Hosting App Check + cloud smoke after deploy
- Ask TOT automatic cloud fallback on a Nano-less browser
- Assessment accuracy on real photographs (synthetic/fixture evidence only unless live-demoed)
- Incorrect/ambiguous Nano discrimination after transient failures

## Human next steps

Follow `docs/HUMAN_HANDOFF.md` (token rotate → Hosting → smoke → video → Devpost).

## Secrets

Never commit `.env.local`, App Check debug tokens, or service-account JSON.
