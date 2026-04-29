export type AppErrorKind =
  | 'Network'
  | 'Auth'
  | 'Forbidden'
  | 'NotFound'
  | 'Validation'
  | 'Conflict'
  | 'RateLimited'
  | 'Server'
  | 'Unknown'

export interface AppError {
  readonly kind: AppErrorKind
  readonly message: string
  readonly fieldErrors?: Readonly<Record<string, string[]>>
  readonly statusCode?: number
  readonly cause?: unknown
}

export const AppError = {
  network: (message = 'Network error', cause?: unknown): AppError => ({ kind: 'Network', message, cause }),
  auth: (message = 'Authentication required', cause?: unknown): AppError => ({ kind: 'Auth', message, statusCode: 401, cause }),
  forbidden: (message = 'Permission denied', cause?: unknown): AppError => ({ kind: 'Forbidden', message, statusCode: 403, cause }),
  notFound: (message = 'Not found', cause?: unknown): AppError => ({ kind: 'NotFound', message, statusCode: 404, cause }),
  validation: (message: string, fieldErrors?: Record<string, string[]>): AppError => ({ kind: 'Validation', message, fieldErrors, statusCode: 400 }),
  conflict: (message = 'Conflict', cause?: unknown): AppError => ({ kind: 'Conflict', message, statusCode: 409, cause }),
  rateLimited: (message = 'Too many requests', cause?: unknown): AppError => ({ kind: 'RateLimited', message, statusCode: 429, cause }),
  server: (message = 'Server error', cause?: unknown): AppError => ({ kind: 'Server', message, statusCode: 500, cause }),
  unknown: (message = 'Unknown error', cause?: unknown): AppError => ({ kind: 'Unknown', message, cause }),
}

export class AppErrorException extends Error {
  readonly error: AppError
  constructor(error: AppError) {
    super(error.message)
    this.name = 'AppErrorException'
    this.error = error
  }
}
