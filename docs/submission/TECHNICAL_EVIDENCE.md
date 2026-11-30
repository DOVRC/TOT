# Technical evidence pack — TOT

Branch: `development/overnight`  
Last submission-prep commit (at authoring): see `git log -1`  
Automated totals at I012: **77** (FE 56 + BE 10 + rules 11)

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
| Atomic publish | `writeBatch` + `getAfter` | emulator 11/11 |
| Backend auth gates | `requireProtected` | integration tests |
| Unfinished APIs | skills controllers | explicit 501 |

## Product evidence

| Feature | Path |
| --- | --- |
| Try TOT | `/` → `/apprentice?skillId=fixture-precision-diagonal-fold-v1` |
| Master Studio | `/master-studio` |
| Community | `/community` |
| Manual Skill Card | synthesize stage → MANUALLY_AUTHORED |

## Runtime caveats (honest)

- Cloud synthesis App Check 403 — BLOCKED  
- Production rules not deployed from overnight session  
- Ask TOT cloud path not runtime-verified  

Full narrative: `docs/PROJECT_STATUS.md`, `docs/EVALUATION_REPORT.md`.
