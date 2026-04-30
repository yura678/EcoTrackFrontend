import type { Id } from '@domain/shared'

export interface Role {
  readonly id: Id<'Role'>
  readonly name: string
  readonly enterpriseId: Id<'Enterprise'> | null
  readonly isSystem: boolean
  readonly permissions: readonly string[]
}
