# Firestore rules review — feature/final-competitive-release

**Baseline production commit:** `1267e0b`  
**Candidate:** `feature/final-competitive-release`  
**Deploy status:** NOT deployed (awaiting supervisor approval)  
**Emulator suite:** 16/16 passed via `firebase emulators:exec --only firestore "npm --prefix firebase test"` (2026-11-30)

## Changed predicates (summary)

| Helper / path | Change |
| --- | --- |
| `cardKeysAllowed(card)` | Nested published `card` map allowlist mirroring frontend `FIRESTORE_SKILL_ALLOWED_KEYS` |
| `cardHasNoPrivateKeys(card)` | Rejects known private keys (`observations`, `examples`, `practiceAttempts`, blobs, etc.) |
| `validPublicationStatus` / `validVisibility` / `validDifficulty` | Enum allowlists |
| `skillMetaTypesValid()` | Type + schemaVersion==1 + positive contentVersion on skill meta writes |
| `cardStructureValid(card, skillId, contentVersion)` | Nested card id/version/author/publication alignment |
| `versionEnvelopeValid(skillId, versionId)` | Immutable version envelope + `versionId == 'v' + contentVersion` + nested card checks |
| `skillMetaSizeBounded()` | Soft title ≤160 / description ≤4000 char bounds |
| `match /skills/{skillId}` create/update | Adds `skillMetaTypesValid()` + `skillMetaSizeBounded()` |
| `match /skills/{skillId}/versions/{versionId}` create | Replaces loose field checks with `versionEnvelopeValid` |

## Explicit limitations

- Firestore rules cannot detect private information embedded in allowed free-text strings.
- Nested array element schemas are not exhaustively validated (list presence only for `steps`).
- Document byte-size cannot be weighed precisely; string length soft bounds only.

## Compatibility intended

- Legacy published skills with allowlisted card fields continue to read.
- Private learner history and expert photographs remain local-only (never accepted keys).
- Immutable published versions remain create-once (`update`/`delete` denied).

## Deployment gate

Do **not** deploy until supervisor reviews this document and the emulator results.
