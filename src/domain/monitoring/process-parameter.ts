import type { Id } from '@domain/shared'

export type ProcessParameterType =
  | 'StackTemperature'
  | 'StackPressure'
  | 'O2Content'
  | 'MoistureContent'
  | 'VolumetricFlow'
  | 'Velocity'

export interface ProcessParameterPoint {
  readonly bucketStart: Date
  // null when a bucket has no valid samples (the time-series uses valid-only averages).
  readonly value: number | null
  readonly unitId: Id<'MeasureUnit'>
  readonly totalPointsCount: number
  readonly validPointsCount: number
}

export interface ProcessParameterLatest {
  readonly emissionSourceId: Id<'EmissionSource'>
  readonly parameterType: ProcessParameterType
  readonly value: number
  readonly unitId: Id<'MeasureUnit'>
  readonly observedAt: Date
}
