import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { AppError, notImplemented } from '../domain/errors.js';
import { assertPublicationEligible, validateSkillCard } from '../domain/skill-validation.js';
import { getSkillRepository } from '../repositories/skill-repository.js';

const MAX_LIST_LIMIT = 50;
const DEFAULT_LIST_LIMIT = 20;

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(MAX_LIST_LIMIT).default(DEFAULT_LIST_LIMIT),
  cursor: z.string().min(1).max(200).optional(),
});

const validateBodySchema = z.object({
  skill: z.unknown(),
  forPublication: z.boolean().optional().default(false),
});

/**
 * Backend skill HTTP surface (COMPETITIVE_004):
 *
 * | Endpoint | Status | Notes |
 * | --- | --- | --- |
 * | GET /api/v1/skills | Implemented | Public published summaries only; Admin re-filters |
 * | GET /api/v1/skills/:id | Implemented | Public published only |
 * | GET /api/v1/skills/:id/versions | Implemented | Public parent required |
 * | POST /api/v1/skills/validate | Implemented | Structural validation; no persistence |
 * | POST/PATCH/publish | 501 retired | Authoritative writes: frontend Firestore client |
 *
 * Frontend remains usable when this server is offline.
 */

export async function listSkillsHandler(request: FastifyRequest, reply: FastifyReply) {
  const query = listQuerySchema.safeParse(request.query);
  if (!query.success) {
    throw new AppError({
      message: 'Invalid list query.',
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      details: query.error.flatten(),
      expose: true,
    });
  }

  const result = await getSkillRepository().listPublic({
    limit: query.data.limit,
    cursor: query.data.cursor,
  });

  if (result.source === 'unavailable') {
    throw new AppError({
      message:
        'Public skill catalog temporarily unavailable (Firebase Admin credentials or Firestore read failed). This is not an empty catalog.',
      statusCode: 503,
      code: 'SERVICE_UNAVAILABLE',
      details: {
        persistenceAvailable: false,
        source: result.source,
        authoritativeWritePath: 'frontend_firestore_client',
      },
      expose: true,
    });
  }

  return reply.code(200).send({
    items: result.items,
    nextCursor: result.nextCursor,
    meta: {
      limit: query.data.limit,
      persistenceAvailable: result.persistenceAvailable,
      source: result.source,
      authoritativeWritePath: 'frontend_firestore_client',
      note: 'Public published skills only. Private drafts and learner history are never exposed.',
    },
  });
}

export async function getSkillHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
) {
  const id = request.params.id?.trim();
  if (!id) {
    throw new AppError({
      message: 'Skill id is required.',
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      expose: true,
    });
  }

  const skill = await getSkillRepository().getPublicById(id);
  if (!skill) {
    throw new AppError({
      message: 'Public skill not found.',
      statusCode: 404,
      code: 'NOT_FOUND',
      expose: true,
    });
  }

  return reply.code(200).send({ skill });
}

export async function listSkillVersionsHandler(
  request: FastifyRequest<{ Params: { id: string } }>,
  reply: FastifyReply,
) {
  const id = request.params.id?.trim();
  if (!id) {
    throw new AppError({
      message: 'Skill id is required.',
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      expose: true,
    });
  }

  const versions = await getSkillRepository().listPublicVersions(id);
  if (versions === null) {
    throw new AppError({
      message: 'Public skill not found.',
      statusCode: 404,
      code: 'NOT_FOUND',
      expose: true,
    });
  }

  return reply.code(200).send({
    skillId: id,
    versions,
    meta: {
      note: 'Version summaries only. Card bodies remain on Firestore client reads under security rules.',
    },
  });
}

export async function validateSkillHandler(request: FastifyRequest, reply: FastifyReply) {
  const body = validateBodySchema.safeParse(request.body);
  if (!body.success) {
    throw new AppError({
      message: 'Request body must include a skill object.',
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      details: body.error.flatten(),
      expose: true,
    });
  }

  if (body.data.skill === null || typeof body.data.skill !== 'object' || Array.isArray(body.data.skill)) {
    throw new AppError({
      message: 'skill must be a JSON object (shareable Skill Card structure). Raw images are rejected.',
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      expose: true,
    });
  }

  const skillObj = body.data.skill as Record<string, unknown>;
  if (
    'imageBase64' in skillObj ||
    'binary' in skillObj ||
    'photoBytes' in skillObj ||
    'practicePhoto' in skillObj
  ) {
    throw new AppError({
      message: 'Binary/image payloads are not accepted by the validation API.',
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      expose: true,
    });
  }

  const report = body.data.forPublication
    ? assertPublicationEligible(body.data.skill)
    : validateSkillCard(body.data.skill);

  const overall = report.hardFailures.length
    ? 'FAIL'
    : report.warnings.length
      ? 'WARNING'
      : report.checks.some((c) => c.severity === 'NOT_VERIFIED')
        ? 'NOT_VERIFIED'
        : 'PASS';

  return reply.code(200).send({
    overall,
    ok: report.ok,
    hardFailures: report.hardFailures,
    warnings: report.warnings,
    checks: report.checks,
    disclaimer:
      'Structural validation does not certify real-world technique correctness or independent expert review.',
    authoritativePublishPath: 'frontend_firestore_client',
  });
}

export async function createSkillHandler(_request: FastifyRequest, _reply: FastifyReply) {
  throw notImplemented(
    'POST /api/v1/skills (retired write path; authoritative: local Dexie + frontend Firestore client)',
  );
}

export async function patchSkillHandler(_request: FastifyRequest, _reply: FastifyReply) {
  throw notImplemented(
    'PATCH /api/v1/skills/:id (retired write path; authoritative: local Dexie + frontend Firestore client)',
  );
}

export async function publishSkillHandler(_request: FastifyRequest, _reply: FastifyReply) {
  throw notImplemented(
    'POST /api/v1/skills/:id/publish (retired; authoritative: frontend publishSkillToFirestore)',
  );
}
