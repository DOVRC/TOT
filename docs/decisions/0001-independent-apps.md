# ADR 0001 — Independent frontend and backend applications

## Status

Accepted

## Context

Hackathon judging rewards hybrid AI product quality, but TOT also needs privileged publication services. A monolithic full-stack coupling would make offline practice and independent deployment harder.

## Decision

Ship one repository with two independently runnable apps: `frontend/` and `backend/`. No root workspace. Communicate through versioned HTTP contracts.

## Consequences

- Duplicate tooling configuration
- Clear failure isolation
- Frontend can demo hybrid AI without backend
- Backend can evolve publication without blocking local practice
