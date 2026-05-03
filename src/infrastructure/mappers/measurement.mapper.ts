import { Id } from '@domain/shared/id'
import type { Measurement, TimeSeriesPoint } from '@domain/measurement'
import type { MeasurementDto, TimeSeriesPointDto } from '@infrastructure/dtos/measurement.dto'

export const toMeasurement = (dto: MeasurementDto): Measurement => ({
  id: Id<'Measurement'>(dto.id),
  windowStart: new Date(dto.windowStart),
  windowEnd: new Date(dto.windowEnd),
  window: dto.window,
  aggregation: dto.aggregation,
  emissionSourceId: Id<'EmissionSource'>(dto.emissionSourceId),
  emissionSourceCode: dto.emissionSourceDto?.code ?? '',
  pollutantId: Id<'Pollutant'>(dto.pollutantId),
  pollutantCode: dto.pollutantDto?.code ?? '',
  deviceId: dto.deviceId ? Id<'MonitoringDevice'>(dto.deviceId) : null,
  unitId: Id<'MeasureUnit'>(dto.unitId),
  unitSymbol: dto.measureUnitDto?.symbol ?? '',
  value: dto.value,
  normalizedValue: dto.normalizedValue,
  uncertainty: dto.uncertainty,
  validPointsCount: dto.validPointsCount,
  expectedPointsCount: dto.expectedPointsCount,
  dataAvailability: dto.dataAvailability,
  isRepresentative: dto.isRepresentative,
  quality: dto.quality,
  qualityNote: dto.qualityNote,
  substitutedBy: dto.substitutedBy ?? null,
  substitutionReason: dto.substitutionReason ?? null,
  substitutedAt: dto.substitutedAt ? new Date(dto.substitutedAt) : null,
  createdAt: new Date(dto.createdAt),
  updatedAt: dto.updatedAt ? new Date(dto.updatedAt) : null,
})

export const toTimeSeriesPoint = (dto: TimeSeriesPointDto): TimeSeriesPoint => ({
  bucketStart: new Date(dto.bucketStart),
  value: dto.value,
  totalPointsCount: dto.totalPointsCount,
  validPointsCount: dto.validPointsCount,
})
