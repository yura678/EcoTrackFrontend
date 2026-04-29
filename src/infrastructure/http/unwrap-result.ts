import type { AxiosResponse } from 'axios'
import { AppError } from '@domain/shared/app-error'
import { Err, Ok, type Result } from '@domain/shared/result'

interface ApiResult<T> {
  isSuccess?: boolean
  result?: T
  data?: T
  message?: string
}

const isApiResultEnvelope = <T>(v: unknown): v is ApiResult<T> =>
  typeof v === 'object' && v !== null && ('isSuccess' in v || 'result' in v)

// Standard error envelope: `data` carries a field-error dictionary ({ "Field": ["msg"] }) when
// the failure is tied to specific inputs, otherwise structured detail or null. `message` always
// holds the human-readable reason.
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

export const unwrap = <T>(response: AxiosResponse): Result<T> => {
  const body = response.data as unknown
  if (isApiResultEnvelope<T>(body)) {
    if (body.isSuccess === false) {
      const message = body.message ?? 'Operation failed'
      return Err(AppError.validation(message, fieldErrorsFromDict(body.data)))
    }
    const inner = (body.result ?? body.data) as T
    return Ok(inner)
  }
  return Ok(body as T)
}
