import type { Id } from '@domain/shared'

export interface Sector {
  readonly id: Id<'Sector'>
  readonly code: string
  readonly name: string
}
