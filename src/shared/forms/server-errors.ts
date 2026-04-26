import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { AppErrorException } from '@domain/shared/app-error'

const lowerFirst = (s: string): string =>
  s.length === 0 ? s : s.charAt(0).toLowerCase() + s.slice(1)

/**
 * Converts a server property path into a react-hook-form field path. Backend (FluentValidation)
 * emits PascalCase, possibly nested/indexed paths like `EmissionLimits[0].Value`; RHF expects
 * camelCase dotted paths like `emissionLimits.0.value`. Each segment is camelCased and `[i]`
 * indices become their own `.i` segments. `fieldMap` remaps a leading segment when the form's
 * field name differs from the DTO property (e.g. `{ EmissionLimits: 'limits' }`).
 *
 * Empty / unmappable keys (FluentValidation cross-field rules report an empty property name)
 * collapse to `root`, RHF's form-level error slot, so they aren't silently dropped.
 */
const toRhfPath = (serverKey: string, fieldMap?: Readonly<Record<string, string>>): string => {
  const segments: string[] = []
  for (const part of serverKey.split('.')) {
    const name = part.replace(/\[\d+\]/g, '')
    if (name) segments.push(name)
    const indices = part.match(/\d+/g)
    if (indices) segments.push(...indices)
  }
  const path = segments
    .map((seg, i) => {
      if (i === 0 && fieldMap?.[seg]) return fieldMap[seg]
      return /^\d+$/.test(seg) ? seg : lowerFirst(seg)
    })
    .join('.')
  return path || 'root'
}

/**
 * Maps server-side validation errors onto a react-hook-form (field-level highlighting). 409
 * conflicts and 404s can also carry field metadata, so errors are mapped regardless of `kind`.
 *
 * Pass `fieldMap` to override a leading segment (or a full key) when the form's vocabulary
 * differs from the backend's (e.g. `{ RepeatPassword: 'confirmPassword' }`).
 *
 * Returns the top-level message (callers no longer toast it — the global MutationCache does —
 * but it's still handy for inline summaries).
 */
export const mapServerErrorsToForm = <T extends FieldValues>(
  error: unknown,
  form: UseFormReturn<T>,
  fieldMap?: Readonly<Record<string, string>>,
): string | undefined => {
  if (!(error instanceof AppErrorException)) {
    return error instanceof Error ? error.message : 'Unknown error'
  }
  const { fieldErrors, message } = error.error
  if (fieldErrors) {
    for (const [field, messages] of Object.entries(fieldErrors)) {
      const msg = messages.join('. ')
      const target = fieldMap?.[field] ?? toRhfPath(field, fieldMap)
      form.setError(target as Path<T>, { message: msg })
    }
  }
  return message
}
