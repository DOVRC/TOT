import type { FastifyReply, FastifyRequest } from 'fastify';
import { notImplemented } from '../domain/errors.js';

export async function listSkillsHandler(_request: FastifyRequest, _reply: FastifyReply) {
  throw notImplemented('GET /api/v1/skills');
}

export async function getSkillHandler(_request: FastifyRequest, _reply: FastifyReply) {
  throw notImplemented('GET /api/v1/skills/:id');
}

export async function createSkillHandler(_request: FastifyRequest, _reply: FastifyReply) {
  throw notImplemented('POST /api/v1/skills');
}

export async function patchSkillHandler(_request: FastifyRequest, _reply: FastifyReply) {
  throw notImplemented('PATCH /api/v1/skills/:id');
}

export async function publishSkillHandler(_request: FastifyRequest, _reply: FastifyReply) {
  throw notImplemented('POST /api/v1/skills/:id/publish');
}

export async function listSkillVersionsHandler(_request: FastifyRequest, _reply: FastifyReply) {
  throw notImplemented('GET /api/v1/skills/:id/versions');
}
