# Technical evidence pack — TOT

Branch: `development/overnight`  
See `git log -1` and `docs/FINAL_SPRINT_REPORT.md`.  
Automated totals (FINAL_SPRINT_005): **84** (FE 62 + BE 10 + rules 12)

## Architecture evidence

- Independent apps: `frontend/`, `backend/` — no root workspace
- Contracts: `contracts/openapi.yaml` (skill HTTP marked redundant / 501)
- Inference policy: `frontend/src/services/inference/policy.ts`
- Private assets: Dexie `neverSync` practice/expert blobs

## Security evidence

| Control | Location | Verification |
| --- | --- | --- |
| Private image cloud forbid | policy + visual engine | unit tests |
| Firestore field allowlists | `sanitize-skill.ts` + `firestore.rules` hasOnly | unit + emulator |
| Atomic publish | `writeBatch` + `getAfter` | emulator 12/12 |
| Backend auth gates | `requireProtected` | integration tests |
| Unfinished APIs | skills controllers | explicit 501 |
| App Check debug provider | `firebase/app.ts` | DEV + localhost only |

## Product evidence

| Feature | Path |
| --- | --- |
| Try TOT | `/` → `/apprentice?skillId=fixture-precision-diagonal-fold-v1` |
| Master Studio | `/master-studio` |
| Community | `/community` |
| Manual Skill Card | synthesize stage → MANUALLY_AUTHORED |
| Synthetic QA fixtures | `/fixtures/qa-synthetic/` (labeled) |

## Runtime evidence (FINAL sprint)

| Item | Result |
| --- | --- |
| Diagnostics A/B/C | IN_CLOUD / ON_DEVICE / ON_DEVICE |
| Master Studio cloud synthesis | AGENT-VERIFIED (consented synthetic) |
| Firestore publish / Community / unpublish | AGENT-VERIFIED |
| Correct-fold Apprentice | ON_DEVICE pass 40149 ms |
| Ask TOT | ON_DEVICE 22884 ms |

## Remaining caveats (honest)

- Incorrect/ambiguous Nano cases LIMITED after `kErrorUnknown`
- Ask TOT cloud fallback not observed on Nano Chrome
- Hosting production App Check not verified this sprint
- Debug token rotation still human-required

Full narrative: `docs/PROJECT_STATUS.md`, `docs/EVALUATION_REPORT.md`, `docs/FINAL_SPRINT_REPORT.md`.
