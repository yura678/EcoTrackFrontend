import type { Coordinates, Id } from '@domain/shared'

export interface Site {
  readonly id: Id<'Site'>
  readonly enterpriseId: Id<'Enterprise'>
  readonly name: string
  readonly address: string
  readonly coords: Coordinates | null
  readonly elevation: number | null
  readonly sanitaryZoneRadiusMeters: number | null
  readonly createdAt: Date
  readonly updatedAt: Date | null
  readonly deletedAt: Date | null
}
