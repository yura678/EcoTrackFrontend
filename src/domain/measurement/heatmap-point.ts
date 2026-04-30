import type { Coordinates, Id } from '@domain/shared'

export interface HeatmapPoint {
  readonly emissionSourceId: Id<'EmissionSource'>
  readonly coords: Coordinates
  readonly value: number
  readonly unitId: Id<'MeasureUnit'>
  readonly totalPointsCount: number
  readonly validPointsCount: number
}
