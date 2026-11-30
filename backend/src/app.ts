import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance } from 'fastify';
import { getEnv, getFrontendOrigins } from './config/env.js';
import { AppError } from './domain/errors.js';
import { initializeFirebaseAdmin } from './integrations/firebase/admin.js';
import { liveHandler, readyHandler } from './controllers/health-controller.js';
import { registerV1Routes } from './routes/v1/index.js';
import { createLogger } from './utils/logger.js';
import { createRequestId } from './utils/request-id.js';

export async function buildApp(): Promise<FastifyInstance> {
  const env = getEnv();
  const logger = createLogger();

  initializeFirebaseAdmin();

  const app = Fastify({
    logger: false,
    bodyLimit: 1_048_576,
    trustProxy: false,
    requestIdHeader: 'x-request-id',
    genReqId: (req) => createRequestId(req.headers['x-request-id'] as string | undefined),
  });

  app.decorateRequest('requestId', '');
  app.decorateRequest('user', undefined);
  app.decorateRequest('appCheckVerified', false);

  await app.register(helmet, {
    global: true,
    contentSecurityPolicy: false,
  });

  await app.register(cors, {
    origin: getFrontendOrigins(env),
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Firebase-AppCheck', 'X-Request-Id'],
  });

  await app.register(rateLimit, {
    max: env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_TIME_WINDOW_MS,
  });

  app.addHook('onRequest', async (request) => {
    request.requestId = request.id;
  });

  app.setErrorHandler((error, request, reply) => {
    const requestId = request.requestId || request.id;

    if (error instanceof AppError) {
      logger.warn(
        {
          requestId,
          code: error.code,
          statusCode: error.statusCode,
          message: error.message,
        },
        'Handled application error',
      );

      return reply.code(error.statusCode).send({
        error: {
          code: error.code,
          message: error.expose ? error.message : 'An unexpected error occurred.',
          requestId,
          details: error.expose ? error.details : undefined,
        },
      });
    }

    const statusCode =
      typeof error === 'object' && error && 'statusCode' in error
        ? Number((error as { statusCode?: number }).statusCode) || 500
        : 500;

    logger.error(
      {
        requestId,
        err: error instanceof Error ? error.message : 'Unknown error',
        statusCode,
      },
      'Unhandled error',
    );

    return reply.code(statusCode).send({
      error: {
        code: statusCode === 429 ? 'RATE_LIMITED' : 'INTERNAL_ERROR',
        message:
          statusCode >= 500
            ? 'An unexpected error occurred.'
            : error instanceof Error
              ? error.message
              : 'Request failed.',
        requestId,
      },
    });
  });

  app.get('/health/live', liveHandler);
  app.get('/health/ready', readyHandler);
  await registerV1Routes(app);

  return app;
}
