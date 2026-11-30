export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'NOT_IMPLEMENTED'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL_ERROR'
  | 'APP_CHECK_FAILED'
  | 'AUTH_FAILED';

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: ApiErrorCode;
  readonly details?: unknown;
  readonly expose: boolean;

  constructor(options: {
    message: string;
    statusCode: number;
    code: ApiErrorCode;
    details?: unknown;
    expose?: boolean;
  }) {
    super(options.message);
    this.name = 'AppError';
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.details = options.details;
    this.expose = options.expose ?? options.statusCode < 500;
  }
}

export function notImplemented(feature: string): AppError {
  return new AppError({
    message: `${feature} is not implemented yet.`,
    statusCode: 501,
    code: 'NOT_IMPLEMENTED',
    expose: true,
  });
}
