import type { AxiosError } from 'axios'
import { AppError, AppErrorException } from '@domain/shared/app-error'

interface ServerError {
  message?: string
  // Standard error envelope: `data` carries structured detail only — a field-error dictionary
  // ({ "Field": ["msg", ...] }) for validation, a domain object for rich cases, or null. The
  // human-readable reason always lives in `message`.
  data?: unknown
}

const fieldErrorsFromDict = (data: unknown): Record<string, string[]> | undefined => {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return undefined
  const out: Record<string, string[]> = {}
  for (const [field, messages] of Object.entries(data as Record<string, unknown>)) {
    if (!Array.isArray(messages)) continue
    const strs = messages.filter((m): m is string => typeof m === 'string')
    if (strs.length > 0) out[field] = strs
  }
  return Object.keys(out).length > 0 ? out : undefined
}

// Backend factories for conflict / not-found / forbidden don't accept fieldErrors, but the
// underlying AppError type does — we attach them post-hoc so consumers like
// mapServerErrorsToForm can place a 409 "Email already in use" under the Email field, not
// just toast it.
const withFieldErrors = (
  base: AppError,
  fieldErrors: Record<string, string[]> | undefined,
): AppError => (fieldErrors ? { ...base, fieldErrors } : base)

export const normalizeAxiosError = (error: AxiosError<ServerError>): AppErrorException => {
  if (!error.response) {
    return new AppErrorException(AppError.network(error.message, error))
  }
  const status = error.response.status
  const raw: unknown = error.response.data

  // The standardized envelope always sets `message` to the real reason and `data` to a
  // field-error dict (or other structured detail / null). `message` is authoritative; field
  // errors, when present, come from the `data` dict. A bare string body is tolerated
  // defensively (e.g. an unwrapped proxy/gateway error).
  let message: string
  let fieldErrors: Record<string, string[]> | undefined

  if (typeof raw === 'string' && raw.length > 0) {
    message = raw
  } else if (raw && typeof raw === 'object') {
    const data = raw as ServerError
    fieldErrors = fieldErrorsFromDict(data.data)
    message = data.message ?? error.message ?? 'Request failed'
  } else {
    message = error.message ?? 'Request failed'
  }

  switch (status) {
    case 400:
      return new AppErrorException(AppError.validation(message, fieldErrors))
    case 401:
      return new AppErrorException(AppError.auth(message, error))
    case 403:
      return new AppErrorException(withFieldErrors(AppError.forbidden(message, error), fieldErrors))
    case 404:
      return new AppErrorException(withFieldErrors(AppError.notFound(message, error), fieldErrors))
    case 409:
      return new AppErrorException(withFieldErrors(AppError.conflict(message, error), fieldErrors))
    case 429:
      return new AppErrorException(AppError.rateLimited(message, error))
    default:
      if (status >= 500) return new AppErrorException(AppError.server(message, error))
      return new AppErrorException(AppError.unknown(message, error))
  }
}
