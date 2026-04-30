import type { Coordinates, Id } from '@domain/shared'

export type EmissionMedium = 'Air' | 'Water'

interface EmissionSourceBase {
  readonly id: Id<'EmissionSource'>
  readonly installationId: Id<'Installation'>
  readonly code: string
  readonly coords: Coordinates | null
  readonly medium: EmissionMedium
  readonly designFlowRate: number
  readonly createdAt: Date
  readonly updatedAt: Date | null
  readonly deletedAt: Date | null
}

export interface AirEmissionSource extends EmissionSourceBase {
  readonly medium: 'Air'
  readonly stackHeightMeters: number
  readonly stackDiameterMeters: number
}

export interface WaterEmissionSource extends EmissionSourceBase {
  readonly medium: 'Water'
  readonly receiver: string
}

export type EmissionSource = AirEmissionSource | WaterEmissionSource
