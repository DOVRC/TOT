import type { FastifyReply, FastifyRequest } from 'fastify';
import { notImplemented } from '../domain/errors.js';

/**
 * Backend skill HTTP surface classification (ITERATION_008 Task D):
 *
 * | Endpoint | Classification | Authoritative path |
 * | --- | --- | --- |
 * | GET /api/v1/skills | Redundant | Frontend Firestore `listPublishedSkillsFromFirestore` |
 * | GET /api/v1/skills/:id | Redundant | Frontend Firestore getDoc / IndexedDB |
 * | GET /api/v1/skills/:id/versions | Redundant | Frontend Firestore version docs |
 * | POST /api/v1/skills | Redundant / optional future | Local Dexie drafts; remote via client Firestore |
 * | PATCH /api/v1/skills/:id | Redundant / optional future | Same |
 * | POST /api/v1/skills/:id/publish | Redundant | Frontend `publishSkillToFirestore` + security rules |
 *
 * These handlers intentionally remain 501 so the product does not pretend Admin
 * CRUD exists. Auth/App Check still gate the mutation routes. Do not report mocked
 * Admin writes as verified production Firebase operations.
 */

export async function listSkillsHandler(_request: FastifyRequest, _reply: FastifyReply) {
  throw notImplemented(
    'GET /api/v1/skills (authoritative path: Firestore client Community Library)',
  );
}

export async function getSkillHandler(_request: FastifyRequest, _reply: FastifyReply) {
  throw notImplemented('GET /api/v1/skills/:id (authoritative path: Firestore/IndexedDB client)');
}

export async function createSkillHandler(_request: FastifyRequest, _reply: FastifyReply) {
  throw notImplemented(
    'POST /api/v1/skills (authoritative path: local Dexie + optional Firestore client)',
  );
}

export async function patchSkillHandler(_request: FastifyRequest, _reply: FastifyReply) {
  throw notImplemented(
    'PATCH /api/v1/skills/:id (authoritative path: local Dexie + Firestore client)',
  );
}

export async function publishSkillHandler(_request: FastifyRequest, _reply: FastifyReply) {
  throw notImplemented(
    'POST /api/v1/skills/:id/publish (authoritative path: frontend publishSkillToFirestore)',
  );
}

export async function listSkillVersionsHandler(_request: FastifyRequest, _reply: FastifyReply) {
  throw notImplemented(
    'GET /api/v1/skills/:id/versions (authoritative path: Firestore versions subcollection)',
  );
}
