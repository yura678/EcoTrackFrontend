import type { Aggregation, AveragingWindow, MeasurementQuality, SubstitutionSource } from '@domain/measurement'

export interface HeatmapPointDto {
  readonly emissionSourceId: string
  readonly latitude: number | null
  readonly longitude: number | null
  readonly value: number
  readonly unitId: string
  readonly totalPointsCount: number
  readonly validPointsCount: number
}

export interface TimeSeriesPointDto {
  readonly bucketStart: string
  readonly value: number
  readonly totalPointsCount: number
  readonly validPointsCount: number
}

// Backend ships emission source / pollutant / unit as nested optional DTOs alongside their
// ids — the frontend domain flattens .code / .symbol for convenient table rendering, so
// these sub-shapes only need the fields we read.
interface MeasurementEmissionSourceDto {
  readonly id: string
  readonly code: string
}

interface MeasurementPollutantDto {
  readonly id: string
  readonly code: string
}

interface MeasurementUnitDto {
  readonly id: string
  readonly symbol: string
}

export interface MeasurementDto {
  readonly id: string
  readonly windowStart: string
  readonly windowEnd: string
  readonly emissionSourceId: string
  readonly emissionSourceDto: MeasurementEmissionSourceDto | null
  readonly pollutantId: string
  readonly pollutantDto: MeasurementPollutantDto | null
  readonly deviceId: string | null
  readonly unitId: string
  readonly measureUnitDto: MeasurementUnitDto | null
  readonly window: AveragingWindow
  readonly aggregation: Aggregation
  readonly value: number
  readonly normalizedValue: number | null
  readonly uncertainty: number | null
  readonly validPointsCount: number
  readonly expectedPointsCount: number
  readonly dataAvailability: number
  readonly isRepresentative: boolean
  readonly quality: MeasurementQuality
  readonly qualityNote: string | null
  // Substitution fields are emitted by the backend only after Phase 2's DTO extension
  // lands; until then they may be absent in responses, so keep them optional on the wire.
  readonly substitutedBy?: SubstitutionSource | null
  readonly substitutionReason?: string | null
  readonly substitutedAt?: string | null
  readonly createdAt: string
  readonly updatedAt: string | null
}
