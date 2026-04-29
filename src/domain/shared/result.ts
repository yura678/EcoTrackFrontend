import { AppErrorException, type AppError } from './app-error'

export type Result<T, E = AppError> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E }

export const Ok = <T>(value: T): Result<T, never> => ({ ok: true, value })
export const Err = <E = AppError>(error: E): Result<never, E> => ({ ok: false, error })

export const Result = {
  ok: Ok,
  err: Err,
  map<T, U, E>(r: Result<T, E>, fn: (v: T) => U): Result<U, E> {
    return r.ok ? Ok(fn(r.value)) : r
  },
  mapErr<T, E, F>(r: Result<T, E>, fn: (e: E) => F): Result<T, F> {
    return r.ok ? r : Err(fn(r.error))
  },
  flatMap<T, U, E>(r: Result<T, E>, fn: (v: T) => Result<U, E>): Result<U, E> {
    return r.ok ? fn(r.value) : r
  },
  getOrThrow<T>(r: Result<T, AppError>): T {
    if (r.ok) return r.value
    throw new AppErrorException(r.error)
  },
  unwrapOr<T, E>(r: Result<T, E>, fallback: T): T {
    return r.ok ? r.value : fallback
  },
}
