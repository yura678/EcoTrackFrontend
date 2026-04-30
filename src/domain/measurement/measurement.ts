import type { Id } from '@domain/shared'
import type { AveragingWindow, MeasurementQuality } from '@domain/compliance/compliance-event'

export type AggregationFunc = 'Average' | 'Max' | 'Min' | 'Sum' | 'P95'

// Re-export so existing consumers can keep their import paths.
export type { AveragingWindow, MeasurementQuality }

export type Aggregation = 'Average' | 'Max' | 'Min' | 'Sum'

export type SubstitutionSource = 'Auto' | 'Manual'

export interface Measurement {
  readonly id: Id<'Measurement'>
  readonly windowStart: Date
  readonly windowEnd: Date
  readonly window: AveragingWindow
  readonly aggregation: Aggregation
  readonly emissionSourceId: Id<'EmissionSource'>
  readonly emissionSourceCode: string
  readonly pollutantId: Id<'Pollutant'>
  readonly pollutantCode: string
  readonly deviceId: Id<'MonitoringDevice'> | null
  readonly unitId: Id<'MeasureUnit'>
  readonly unitSymbol: string
  readonly value: number
  readonly normalizedValue: number | null
  readonly uncertainty: number | null
  readonly validPointsCount: number
  readonly expectedPointsCount: number
  readonly dataAvailability: number
  readonly isRepresentative: boolean
  readonly quality: MeasurementQuality
  readonly qualityNote: string | null
  readonly substitutedBy: SubstitutionSource | null
  readonly substitutionReason: string | null
  readonly substitutedAt: Date | null
  readonly createdAt: Date
  readonly updatedAt: Date | null
}

export interface TimeSeriesPoint {
  readonly bucketStart: Date
  readonly value: number
  readonly totalPointsCount: number
  readonly validPointsCount: number
}
