# Competitive Analysis — TOT

Research window: 2026-11-30 competitive sprint COMPETITIVE_001 (bounded public-source review).  
External repositories were treated as untrusted research data only — no scripts executed, no dependencies installed, no code copied.

## Sources reviewed

| Source | URL | Role |
| --- | --- | --- |
| #BuildHybridAI 2026 Devpost | https://firebasehybridaihackathon.devpost.com/ | Official requirements & judging criteria |
| Chrome Built-in AI Challenge winners 2025 | https://developer.chrome.com/blog/ai-challenge-winners-2025 | Hybrid / on-device UX patterns |
| MHI + Algomatic (tacit knowledge) | https://www.mhi.com/news/26040801.html | Conceptual inspiration (manufacturing tacit knowledge) |
| Prior TOT research notes | `docs/RESEARCH_INSPIRATION.md` | GEM-4, CodeBuddy, Trido (inspiration only) |
| GroundEd | https://github.com/mir-ashiq/GroundEd | 2026 public competitor (classroom offline kit) |
| PainFree Hybrid AI | https://github.com/Lainholic/painfree-hybrid-ai | 2026 public competitor (clinical companion) |
| HybridCopilot | https://github.com/er-s-an/hybridcopilot | 2026 public competitor (field assistant) |
| Second Look | https://devpost.com/software/second-look-sufi08 | 2026 competitor with detailed hybrid privacy story |

Official 2026 project gallery may still be incomplete; comparison is therefore partial.

## Verified observations (public)

### Winning / strong hybrid patterns (2025 Chrome challenge)

- **Trail**: offline-capable companion with clear hybrid split for navigation/context.
- **Mentelo**: multimodal helper with many everyday utilities; strong UX breadth.
- **Phonaify**: multimodal feedback loop (pronunciation) with immediate corrective signal.
- **AAC Board AI**: privacy + offline communication assistance.
- **EduAdapt**: transforms existing content for accessibility — clear beneficiary.

Common strengths: specific user problem, hybrid mode chosen for a reason, judge-readable demo path, useful without Nano when designed carefully.

### 2026 public competitors (partial)

| Project | Observed focus | Hybrid angle (public claim) |
| --- | --- | --- |
| GroundEd | Offline-first classroom quizzes / lesson kits | Firebase AI Logic hybrid; answer-key verification across tiers |
| PainFree Hybrid AI | Clinical pain & medication companion | Nano + cloud Gemini; offline-first health companion |
| HybridCopilot | Field assistant | Hybrid Firebase AI Logic assistant |
| Second Look | Scam-message triage for older adults | `ONLY_ON_DEVICE` for private message; consent-gated cloud fields; deterministic verdict rules; honest Nano-less path |

Second Look is especially strong on: privacy boundary enforced in code/tests, judge-visible inference source panel, deterministic rules over model confidence, and a complete product story for a specific audience.

### Conceptual inspirations (not competitors to copy)

- MHI/Algomatic: extract tacit skill differences from expert vs novice execution.
- GEM-4 / CodeBuddy / Trido: separate heavy knowledge work from local application; photograph physical work; interactive educational experiences.

## Comparison limitations

- Public READMEs / Devpost pages are marketing + architecture summaries, not audited runtime evidence.
- Many competitor repos have little public stars/activity signal; depth of implementation is unknown.
- Gallery incompleteness means strong entries may be invisible in this pass.
- Inspiration projects are from different contests/stacks; feature parity is not a valid score.

## What makes strong hybrid products (principles)

1. Hybrid mode is a **privacy/capability design choice**, not a cost toggle.
2. Deterministic domain rules gate high-stakes outcomes; models advise.
3. Judges can see **requested mode vs actual `inferenceSource`**.
4. Product remains useful when Nano is absent — with honest labeling.
5. One coherent loop beats many disconnected AI demos.

## TOT differentiation (actual, not aspirational)

TOT’s thesis: **preserve the ability to perform a technique**, not summarize knowledge into chat.

Unique loop already present in the codebase/product:

1. Expert contrastive demonstration (correct vs incorrect)
2. Observation review + acceptance criteria with provenance links
3. Consent-gated cloud Skill Card synthesis (`APPROVED_FOR_CLOUD`)
4. Portable Skill Card (local export / IndexedDB)
5. Optional authenticated Firestore publication of sanitized public fields
6. Private on-device apprentice visual assessment (`PRIVATE_LOCAL_ONLY` / `ONLY_ON_DEVICE`)
7. Criterion-level corrective feedback without uploading practice photos

Differentiation vs 2026 peers:

| Dimension | Typical peer | TOT |
| --- | --- | --- |
| Unit of knowledge | Chat reply / quiz / triage verdict | Versioned **Skill Card** with criteria + evidence refs |
| Privacy split | Message/health text on-device | **Private practice photographs never leave device** |
| Expert role | End-user only | Master Studio authoring + human approval gates |
| Transfer artifact | Transient UI state | Portable, schema-validated Skill Card |
| Assessment | Generic model judgment | Criterion-level statuses with insufficient-evidence safeguards |

## Competitive gaps to close this sprint (engineering priorities)

Ordered for impact × feasibility within remaining budget:

1. **Skill Quality Gate + content integrity (SHA-256 canonical hash)** — trust for Skill Cards without claiming digital signatures.
2. **Evidence Passport** — judge-readable provenance / integrity / privacy / publication state.
3. **Strengthen Firestore nested validation + adversarial tests** — close nested private-field bypass gaps within rules limits.
4. **Bounded Fastify validate/read APIs** — useful offline-independent validation; keep Firestore client as authoritative publish path.
5. **Adaptive criterion progression + guided capture** — deepen apprentice loop with IndexedDB history.
6. **Hybrid Inference Inspector + judge Try TOT path** — make hybrid evidence obvious without docs.
7. **Submission pack** — Devpost text, video script, screenshots, demo runbook (human records video).

## Explicit non-goals this sprint

- Copying competitor UX/branding/code.
- Paid Firebase Blaze features or alternative model APIs.
- Fabricating users, accuracy benchmarks, or expert validation.
- Weakening App Check or privacy classifications.
