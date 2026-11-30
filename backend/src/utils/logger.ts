import pino from 'pino';
import { getEnv } from '../config/env.js';

const SENSITIVE_KEYS = [
  'authorization',
  'password',
  'token',
  'idtoken',
  'secret',
  'credential',
  'privatekey',
  'apikey',
  'x-firebase-appcheck',
];

function redactValue(key: string, value: unknown): unknown {
  const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (SENSITIVE_KEYS.some((item) => normalized.includes(item))) {
    return '[REDACTED]';
  }
  return value;
}

export function createLogger(name = 'tot-backend') {
  const env = getEnv();
  return pino({
    name,
    level: env.LOG_LEVEL,
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers["x-firebase-appcheck"]',
        'headers.authorization',
        'headers["x-firebase-appcheck"]',
      ],
      censor: '[REDACTED]',
    },
    serializers: {
      err: pino.stdSerializers.err,
    },
    formatters: {
      log(object) {
        const result: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(object)) {
          result[key] = redactValue(key, value);
        }
        return result;
      },
    },
  });
}
