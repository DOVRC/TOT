# Product Spec — TOT

## Identity

- **Name:** TOT
- **Acronym:** Transfer of Techniques
- **Inspiration:** Thoth / Tot — wisdom, writing, knowledge
- **Language:** English
- **Platform:** Web / Chrome

## Problem

Practical skills contain tacit knowledge that written tutorials fail to transfer. Experts struggle to articulate the difference between correct and incorrect execution. Apprentices struggle to know whether their attempt is right.

## Solution

TOT captures contrastive examples, structures expert-approved Skill Cards, and gives apprentices private on-device visual feedback against observable acceptance criteria.

## Core questions

1. How do I perform this skill?
2. How do I know whether I performed it correctly?

## Primary users

- **Masters / experts:** craftspeople, instructors, heritage practitioners
- **Apprentices / learners:** students and trainees practicing offline-capable Skill Cards

## Master Studio workflow (Phase 2)

1. **Define** skill metadata (minimal start allowed).
2. **Capture** ordered steps with correct/incorrect photographs (device-local).
3. **Analyze** contrastively on-device (`PRIVATE_LOCAL_ONLY` / `ONLY_ON_DEVICE`).
4. **Review** AI suggestions; accept/edit/reject; add expert observations.
5. **Consent** to the exact structured payload before any cloud call.
6. **Synthesize** Skill Card in cloud (`APPROVED_FOR_CLOUD` / `ONLY_IN_CLOUD`).
7. **Card review** with required human approval before sharing.
8. **Transfer** via local save, portable export/import (remote publish later).

## Non-goals (MVP)

- Generic chatbot tutoring
- LMS course management
- Model fine-tuning / training claims
- Safety certification or professional licensing assessments
- Simulated apprentice assessment results before Phase 3

## Demonstration domain

Paper folding / origami — safe, inexpensive, visually inspectable. Domain model remains generic.

Reference demo guidance: **Precision diagonal fold** (`frontend/src/domain/fixtures/precision-diagonal-fold.ts`). Proposed criteria only; not experimentally validated. Collect original photographs; do not ship copyrighted images.
