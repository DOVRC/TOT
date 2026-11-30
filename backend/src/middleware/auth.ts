import type { FastifyReply, FastifyRequest } from 'fastify';
import { AppError } from '../domain/errors.js';
import {
  getAppCheckOrThrow,
  getAuthOrThrow,
  isFirebaseAdminReady,
} from '../integrations/firebase/admin.js';

export interface AuthenticatedUser {
  uid: string;
  email?: string;
  emailVerified?: boolean;
}

declare module 'fastify' {
  interface FastifyRequest {
    user?: AuthenticatedUser;
    appCheckVerified?: boolean;
    requestId: string;
  }
}

function extractBearerToken(header?: string): string | null {
  if (!header) {
    return null;
  }
  const [scheme, token] = header.split(' ');
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) {
    return null;
  }
  return token.trim();
}

export async function requireAuth(request: FastifyRequest, _reply: FastifyReply): Promise<void> {
  if (!isFirebaseAdminReady()) {
    throw new AppError({
      message: 'Authentication service is unavailable.',
      statusCode: 503,
      code: 'SERVICE_UNAVAILABLE',
      expose: true,
    });
  }

  const token = extractBearerToken(request.headers.authorization);
  if (!token) {
    throw new AppError({
      message: 'Missing or invalid Authorization Bearer token.',
      statusCode: 401,
      code: 'UNAUTHORIZED',
      expose: true,
    });
  }

  try {
    const decoded = await getAuthOrThrow().verifyIdToken(token, true);
    request.user = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: decoded.email_verified,
    };
  } catch {
    throw new AppError({
      message: 'Firebase ID token verification failed.',
      statusCode: 401,
      code: 'AUTH_FAILED',
      expose: true,
    });
  }
}

export async function requireAppCheck(
  request: FastifyRequest,
  _reply: FastifyReply,
): Promise<void> {
  if (!isFirebaseAdminReady()) {
    throw new AppError({
      message: 'App Check verification service is unavailable.',
      statusCode: 503,
      code: 'SERVICE_UNAVAILABLE',
      expose: true,
    });
  }

  const appCheckToken = request.headers['x-firebase-appcheck'];
  const token = Array.isArray(appCheckToken) ? appCheckToken[0] : appCheckToken;
  if (!token) {
    throw new AppError({
      message: 'Missing X-Firebase-AppCheck token.',
      statusCode: 401,
      code: 'APP_CHECK_FAILED',
      expose: true,
    });
  }

  try {
    await getAppCheckOrThrow().verifyToken(token);
    request.appCheckVerified = true;
  } catch {
    throw new AppError({
      message: 'Firebase App Check token verification failed.',
      statusCode: 401,
      code: 'APP_CHECK_FAILED',
      expose: true,
    });
  }
}

export async function requireProtected(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  await requireAppCheck(request, reply);
  await requireAuth(request, reply);
}
