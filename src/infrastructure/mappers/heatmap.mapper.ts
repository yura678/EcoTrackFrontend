import { Id } from '@domain/shared/id'
import { isValidCoordinates } from '@domain/shared/coordinates'
import type { HeatmapPoint } from '@domain/measurement'
import type { HeatmapPointDto } from '@infrastructure/dtos/measurement.dto'

export const toHeatmapPoint = (dto: HeatmapPointDto): HeatmapPoint | null => {
  if (!isValidCoordinates({ lat: dto.latitude, lng: dto.longitude })) return null
  return {
    emissionSourceId: Id<'EmissionSource'>(dto.emissionSourceId),
    coords: { lat: dto.latitude as number, lng: dto.longitude as number },
    value: dto.value,
    unitId: Id<'MeasureUnit'>(dto.unitId),
    totalPointsCount: dto.totalPointsCount,
    validPointsCount: dto.validPointsCount,
  }
}

export const toHeatmapPoints = (dtos: readonly HeatmapPointDto[]): readonly HeatmapPoint[] =>
  dtos.map(toHeatmapPoint).filter((p): p is HeatmapPoint => p !== null)
