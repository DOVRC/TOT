# Human handoff — TOT competition release candidate

You do not need the overnight ChatGPT thread. Use this checklist.

## 1. Final Git branch and commit

- Branch: `development/overnight`
- See `git log -1` after the release-candidate commit (`chore: finalize TOT competition release candidate`).
- Working tree should be clean after that commit.

## 2. Commands to start TOT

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

## 3. App Check token rotation

1. Firebase Console → App Check → Manage debug tokens.
2. Revoke any previously exposed localhost debug token.
3. On localhost DEV, reload TOT, copy the new console debug token, register it.
4. Do not commit tokens. Do not disable App Check or replay protection.

## 4. GitHub repository publication

```bat
git push -u origin development/overnight
```

Only after you authorize a public remote. Review `git status` and secret scan first.

## 5. Firebase Hosting deployment

```bat
cd frontend
npm run build
cd ..
firebase deploy --only hosting --project tot-ai-44de9
```

Requires explicit authorization. SPA rewrites already in `firebase.json`.

## 6. Production App Check verification

- Confirm reCAPTCHA Enterprise site key for Hosting domain.
- Confirm debug provider is **not** active in production builds (`import.meta.env.DEV` gate).
- Open production Diagnostics → Test A.

## 7. Production cloud inference test

Diagnostics Test A must report `IN_CLOUD` with real latency. Do not claim success from localhost alone.

## 8. Production local inference test

Google Chrome profile with Gemini Nano → Diagnostics B/C and Apprentice assessment → expect `ON_DEVICE`.

## 9. Production Authentication and Firestore smoke

1. Sign in with Google on authorized Hosting domain.
2. Publish a disposable `TOT QA TEST …` Skill Card.
3. Verify Community Library → download → unpublish/archive.
4. Confirm no practice photographs in Firestore.

## 10. Original photograph collection

Replace synthetic QA fixtures with authorized real expert/apprentice photographs for evaluation credibility. Keep them `PRIVATE_LOCAL_ONLY`.

## 11. Recommended demonstration sequence (~3 min)

1. Landing → Try TOT (no account).
2. Example Skill Card → private practice photo → on-device assessment + corrective feedback.
3. Ask TOT on public Skill Card text.
4. Master Studio: correct/incorrect examples → local analysis → consented cloud synthesis → Skill Card.
5. Library → Community (signed-in) → offline reload of local card.
6. Settings/Diagnostics only if judges ask.

## 12. Devpost submission checklist

- [ ] Public repo URL
- [ ] Hosting URL https://tot-ai-44de9.web.app
- [ ] Demo video uploaded
- [ ] Claims match `docs/EVALUATION_REPORT.md` / `docs/FINAL_SPRINT_REPORT.md`
- [ ] Privacy wording accurate (no fabricated Nano/cloud results)

## Do not do without authorization

- Enable Blaze / billing
- Disable App Check
- Push or Hosting deploy (until you decide)
- Submit Devpost / YouTube
