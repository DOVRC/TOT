# Demo runbook — TOT

## Before recording

1. Use **Chrome** with Gemini Nano available (developer profile previously verified).
2. Open **https://tot-ai-44de9.web.app** (production) OR local `http://127.0.0.1:5173` for unreleased Adaptive / Passport UI.
3. Confirm App Check works on Hosting (reCAPTCHA Enterprise). Do **not** use revoked debug tokens.
4. Optional: sign in with Google for Community publish demo.
5. Have a clearly labeled synthetic QA fixture ready in Apprentice (or a non-sensitive practice photo).

## Strongest demo path (~3 minutes)

1. Overview → brand message  
2. **Try TOT** → fixture Skill Card  
3. Guided capture + upload synthetic correct fixture → wait for **ON_DEVICE** assessment  
4. Show Adaptive progression (feature branch / after deploy)  
5. Ask TOT → **ON_DEVICE**  
6. Master Studio Skill Card → Evidence Passport / Quality Gate  
7. Community Library (honest empty state OK)  
8. Close on Overview  

## Fallback if Nano unavailable

- Manual practice mode (labeled; `inferenceSource=UNKNOWN`)  
- Ask TOT cloud fallback: verify only on a separate Nano-less browser with public text; document if App Check / Nano-less path LIMITED  

## Never demo

- Private photos of real people without consent  
- Secrets / `.env` / debug tokens  
- Fabricated inference sources  
