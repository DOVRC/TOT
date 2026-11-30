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
6. Confirm InferenceMeta shows requested mode / actual source. Private photos stay on-device.
7. If on-device fails transiently, use **Retry** or Manual practice — never expect cloud for private photos.

## Expert path (optional)

1. Master Studio → create skill → add correct/incorrect examples.
2. Run on-device contrastive analysis.
3. Accept observations → review exact payload → consent → cloud synthesis **or** **Finalize Skill Card manually (MANUALLY_AUTHORED)**.
4. Approve → open in Apprentice Mode / Library.
5. Signed-in: publish metadata to Community (no photographs), download elsewhere, unpublish QA skills.

## Privacy expectations

| Data | Rule |
| --- | --- |
| Practice / expert photographs | `ONLY_ON_DEVICE`, IndexedDB `neverSync` |
| Cloud synthesis | Consent required; no photographs in payload |
| Ask TOT | Public Skill Card fields only |
| Synthetic QA fixtures | Labeled engineering test images |

## What not to expect

- Certified accuracy on real photographs (fixture/synthetic evidence only unless demoed live).
- Mandatory registration for local practice.
- Cloud fallback for private visual assessment.

## Commands

```bat
setup.bat
start.bat
```

Chrome with Gemini Nano preferred for on-device demos. Brave is fine for cloud-only Diagnostics.
