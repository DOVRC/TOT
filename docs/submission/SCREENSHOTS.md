# Screenshot shot list (non-sensitive / synthetic only)

Capture from local production preview `http://127.0.0.1:4173` or Hosting after release deploy. Use labeled synthetic QA data only.

| # | Scene | Route | Notes |
| --- | --- | --- | --- |
| 1 | Landing / brand | `/` | First viewport: TOT brand + one headline + CTA |
| 2 | Master Studio contrast | `/master` | Correct vs incorrect examples side-by-side |
| 3 | Skill Card + Quality Gate | Skill viewer | Show PASS/WARNING states; no private photos |
| 4 | Evidence Passport | Skill viewer / Community detail | Public metadata only |
| 5 | Community Library | `/community` | Published catalog + passport on inspect |
| 6 | Apprentice capture guidance | `/apprentice` | Criterion framing checklist (no private faces) |
| 7 | Adaptive progression | Apprentice panel | Empty history → Not assessed (honest) |
| 8 | AI Diagnostics A/B/C | `/diagnostics` | Actual IN_CLOUD / ON_DEVICE sources |
| 9 | Ask TOT | Skill Ask panel | Public text; show inference source |
| 10 | Offline / PWA | Reload offline | Library still opens locally |

Store raw captures under an ignored `artifacts/screenshots/` folder unless the developer approves publication.
