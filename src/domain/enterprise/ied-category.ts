import type { Id } from '@domain/shared'

// Mirrors backend Api.Dtos.IedCategoryDto — Code is the EU IED reference (e.g. "1.1", "2.3.b"),
// Description is the (optional) human-readable subject. There is NO `name` field on the backend.
export interface IedCategory {
  readonly id: Id<'IedCategory'>
  readonly code: string
  readonly description: string | null
}
