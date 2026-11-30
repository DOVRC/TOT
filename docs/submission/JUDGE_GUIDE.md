# Judge guide — TOT (Web / Chrome)

**Product:** TOT — Transfer of Techniques  
**Tagline:** Don't just preserve knowledge. Preserve the ability to do.  
**Hosted (if deployed):** https://tot-ai-44de9.web.app  
**Local:** http://127.0.0.1:5173 (`frontend`)

## Fast path (no account)

1. Open Overview.
2. Click **Try TOT — private practice demo**.
3. Read acceptance criteria for *Precision diagonal fold* (fixture).
4. Optionally use **Ask TOT** suggestion chips (public Skill Card text).
5. Upload a practice JPEG/PNG **or** enable Manual practice mode if Gemini Nano is unavailable.
6. Confirm the UI shows requested mode / actual source when inference runs. Private photos stay on-device.

## Expert path (optional)

1. Master Studio → create skill → add correct/incorrect examples.
2. Run on-device contrastive analysis.
3. Accept observations → consent → try cloud synthesis **or** **Finalize Skill Card manually (MANUALLY_AUTHORED)** if App Check blocks cloud.
4. Approve → open in Apprentice Mode / Library.

## Privacy expectations

| Data | Rule |
| --- | --- |
| Practice / expert photographs | `ONLY_ON_DEVICE`, IndexedDB `neverSync` |
| Cloud synthesis | Consent required; no photographs in payload |
| Ask TOT | Public Skill Card fields only |

## What not to expect

- Certified accuracy on real photos (fixture/synthetic evidence only).
- Live Community Library data until Firestore rules are deployed.
- Successful cloud synthesis until App Check debug token is registered for localhost.

## Commands

```bat
setup.bat
start.bat
```

```bat
cd frontend && npm test -- --run
cd backend && npm test -- --run
firebase emulators:exec --only firestore "npm --prefix firebase test"
```
