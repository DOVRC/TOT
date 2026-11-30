# Firebase Setup — TOT

Do **not** enable billing / upgrade to Blaze unless explicitly authorized.  
Do **not** enable Google Analytics by default. Use **Gemini Developer API**.

## Active project

| Field | Value |
| --- | --- |
| Display name | TOT AI |
| Project ID | `tot-ai-44de9` |
| Web app | TOT Web |
| Hosting URL | https://tot-ai-44de9.web.app |
| Billing | Spark (free) |
| Google Analytics | Disabled |
| Local default project | `.firebaserc` → `tot-ai-44de9` |

`setup.bat` and `start.bat` do **not** require Firebase CLI authentication. They only install/run the independent Node apps.

## Firebase CLI (local machine)

### Install

```bat
npm install -g firebase-tools
firebase --version
```

On Windows PowerShell, if `firebase` is not found after install, ensure `%APPDATA%\npm` is on `PATH`, then reopen the terminal.

### Authenticate

```bat
firebase login
```

If the CLI prints a device/login URL instead of opening a browser:

1. Open the printed URL and complete Google sign-in.
2. Copy the authorization code.
3. Run: `firebase login <authorizationCode>`

Verify:

```bat
firebase login:list
firebase projects:list
```

Confirm `tot-ai-44de9` appears.

### Associate this repository

The repo already contains:

- `.firebaserc` with default project `tot-ai-44de9`
- `firebase.json` (Hosting → `frontend/dist`, Firestore rules/indexes)
- `firebase/firestore.rules` (restrictive; client writes denied)

Do **not** run `firebase init` if it would overwrite those files.

```bat
firebase use
firebase use tot-ai-44de9
```

## Mandatory console steps

1. **Create Firebase project** — done (`tot-ai-44de9`).
2. **Register a Web app** — done (`TOT Web`).
3. **Populate `frontend/.env.local`** with public web config:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID=tot-ai-44de9`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID` (if provided)
   - `VITE_FIREBASE_STORAGE_BUCKET` (if provided)
   - `VITE_FIREBASE_CLOUD_MODEL=gemini-3.5-flash-lite` (override only with a currently supported free-tier model)
   - `VITE_FIREBASE_APPCHECK_SITE_KEY` when reCAPTCHA v3 is configured
4. **Enable Firebase AI Logic** (`AI Services` → `AI Logic` → Get started).
5. **Select Gemini Developer API** (not Vertex / Agent Platform for the initial build).
6. **Configure App Check**. AI Logic setup enforces App Check. For local development, register **individual debug tokens** per developer machine. Never commit debug tokens.
7. Set `VITE_FIREBASE_APPCHECK_SITE_KEY` when using reCAPTCHA v3 in the web app.
8. **Enable Authentication** (Email/Password and/or Google as needed for the demo).
9. **Create Cloud Firestore** in production mode initially; deploy restrictive rules from `firebase/firestore.rules` when authorized.
10. **Authorized domains**: ensure `localhost` is allowed for Auth during development. After hosting deploy, `tot-ai-44de9.web.app` / custom domains as needed.
11. **Backend credentials**:
    - Prefer Application Default Credentials (`gcloud auth application-default login`) for local development.
    - Or set `GOOGLE_APPLICATION_CREDENTIALS` to a key file stored **outside** the repository.
    - Set `FIREBASE_PROJECT_ID=tot-ai-44de9` in `backend/.env.local`.
12. Deploy Firestore rules when authorized (see Future deployment commands).
13. Firebase Hosting already points at `frontend/dist` via root `firebase.json` (deploy only when authorized).
14. Add collaborators Daniel and Yulian with least-privilege IAM / Firebase roles needed for development.

## Remaining console actions (current)

Still expected before full hybrid AI runtime verification:

- Enable Firebase AI Logic + Gemini Developer API
- Configure App Check (reCAPTCHA site key and/or debug tokens)
- Enable Authentication providers needed for the demo
- Create Firestore database if not already created
- Confirm Auth authorized domains include `localhost`
- Configure backend ADC / credentials outside the repo
- Add teammate collaborator access if not done

## Future deployment commands (do not run until authorized)

Build frontend first:

```bat
cd frontend
npm run build
cd ..
```

Deploy Hosting only:

```bat
firebase deploy --only hosting --project tot-ai-44de9
```

Deploy Firestore rules/indexes only:

```bat
firebase deploy --only firestore:rules,firestore:indexes --project tot-ai-44de9
```

Hosting serves **only** the frontend SPA from `frontend/dist`. The Fastify backend is **not** exposed through Firebase Hosting and remains independently deployable.

## Optional

- Storage (not required for private practice photos; those stay local)
- Analytics (default: off)
- Additional Auth providers

## Blocked / do not do

- Activate billing for Vertex AI just to unblock MVP
- Commit service account JSON
- Disable App Check in production code paths
- Put private keys into `VITE_*` variables
- Run `firebase init` over existing config
- Deploy without explicit authorization

## Validation checklist

| Check | How |
| --- | --- |
| CLI project association | `firebase use` → `tot-ai-44de9` |
| Local inference | AI Diagnostics → Test B / D on Chrome 139+ with Prompt API multimodal flag |
| Cloud inference | AI Diagnostics → Test A |
| Hybrid source metadata | AI Diagnostics → Test C, inspect displayed source |
| Backend auth rejection | Call `POST /api/v1/skills` without tokens → 401/503 |
| App Check rejection | Protected route without `X-Firebase-AppCheck` → 401/503 |

## On-device prerequisites

- Chrome Desktop **139+**
- Enable `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input`
- User-initiated model preparation (Settings or Diagnostics)
- Hardware capable of Gemini Nano download/execution

Reference: [Firebase AI Logic hybrid get started](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started)
