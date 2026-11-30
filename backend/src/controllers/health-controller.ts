import type { FastifyReply, FastifyRequest } from 'fastify';
import { getLiveHealth, getReadyHealth, getStatus } from '../services/health-service.js';

export async function liveHandler(_request: FastifyRequest, reply: FastifyReply) {
  return reply.code(200).send(getLiveHealth());
}

export async function readyHandler(_request: FastifyRequest, reply: FastifyReply) {
  const body = getReadyHealth();
  const code = body.status === 'not_ready' ? 503 : 200;
  return reply.code(code).send(body);
}

export async function statusHandler(_request: FastifyRequest, reply: FastifyReply) {
  return reply.code(200).send(getStatus());
}
