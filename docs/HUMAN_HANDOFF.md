# Human handoff — TOT competition release

You do not need the overnight ChatGPT thread. Use this checklist.

## 1. Live production application

- **URL:** https://tot-ai-44de9.web.app
- **Repo:** https://github.com/DOVRC/TOT (`main`)
- Classic Firebase Hosting on Spark. Do not switch to App Hosting / Blaze without authorization.

## 2. Commands to start TOT locally

```bat
setup.bat
start.bat
```

Or:

```bat
cd frontend && npm run dev
cd backend && npm run dev
```

Frontend: http://127.0.0.1:5173 — Backend health: http://127.0.0.1:8000/health/live

## 3. App Check token rotation (localhost debug only)

Production uses **reCAPTCHA Enterprise** only. Debug tokens are for localhost DEV.

1. Firebase Console → App Check → Manage debug tokens.
2. **Revoke** any previously exposed localhost debug token.
3. On localhost DEV, reload TOT, copy the new console debug token, register it.
4. Do not commit tokens. Do not disable App Check or replay protection.
5. See `docs/APPCHECK_DEBUG_TOKENS.md`.

## 4. GitHub repository

Public at https://github.com/DOVRC/TOT. Homepage field should be https://tot-ai-44de9.web.app.

## 5. Firebase Hosting redeploy (when authorized)

```bat
cd frontend
npm ci
npm run build
cd ..
firebase deploy --only hosting --project tot-ai-44de9
```

SPA rewrites already in `firebase.json` (`frontend/dist` → `**` → `/index.html`).

## 6. Production App Check verification

- Confirm reCAPTCHA Enterprise site key covers Hosting domain.
- Confirm debug provider is **not** active in production builds (`import.meta.env.DEV` + localhost gate).
- Open production Diagnostics → Test A → expect real `IN_CLOUD`.

## 7. Production cloud / local / hybrid inference

| Test | Expected |
| --- | --- |
| A | `IN_CLOUD` with real latency |
| B | `ON_DEVICE` when Gemini Nano available |
| C | Actual `inferenceSource` (`ON_DEVICE` or `IN_CLOUD`) |

Do not claim success from localhost alone.

## 8. Production Authentication and Firestore smoke

1. Sign in with Google on Hosting domain (Settings).
2. Optionally publish a disposable `TOT QA TEST …` Skill Card.
3. Verify Community Library → download → unpublish/archive.
4. Confirm no practice photographs in Firestore.

## 9. Original photograph collection

Replace synthetic QA fixtures with authorized real expert/apprentice photographs for evaluation credibility. Keep them `PRIVATE_LOCAL_ONLY`.

## 10. Recommended demonstration sequence (~3 min)

1. Landing → Try TOT (no account).
2. Example Skill Card → private practice photo → on-device assessment + corrective feedback.
3. Ask TOT on public Skill Card text.
4. Master Studio: correct/incorrect examples → local analysis → consented cloud synthesis → Skill Card.
5. Library → Community (signed-in) → offline reload of local card.
6. Settings/Diagnostics only if judges ask.

## 11. Devpost submission checklist

- [x] Public repo URL — https://github.com/DOVRC/TOT
- [x] Hosting URL — https://tot-ai-44de9.web.app
- [ ] Demo video uploaded
- [ ] Claims match `docs/EVALUATION_REPORT.md` / `docs/FINAL_SPRINT_REPORT.md`
- [ ] Privacy wording accurate (no fabricated Nano/cloud results)

## Do not do without authorization

- Enable Blaze / billing
- Disable App Check
- Submit Devpost / YouTube
- Deploy Fastify to a paid host
