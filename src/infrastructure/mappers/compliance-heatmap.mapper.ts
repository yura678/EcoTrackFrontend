import { Id } from '@domain/shared/id'
import { isValidCoordinates } from '@domain/shared/coordinates'
import { parseSeverityLevel } from '@domain/compliance'
import type { ComplianceHeatmapPoint } from '@domain/compliance'
import type { ComplianceHeatmapPointDto } from '@infrastructure/dtos/compliance.dto'

export const toComplianceHeatmapPoint = (dto: ComplianceHeatmapPointDto): ComplianceHeatmapPoint | null => {
  if (!isValidCoordinates({ lat: dto.latitude, lng: dto.longitude })) return null
  return {
    emissionSourceId: Id<'EmissionSource'>(dto.emissionSourceId),
    emissionSourceCode: dto.emissionSourceCode,
    installationId: Id<'Installation'>(dto.installationId),
    installationName: dto.installationName,
    coords: { lat: dto.latitude as number, lng: dto.longitude as number },
    limit:
      dto.limitId && dto.limitPeriod && dto.limitValue !== null && dto.limitUnitSymbol
        ? {
            id: Id<'Limit'>(dto.limitId),
            period: dto.limitPeriod,
            value: dto.limitValue,
            unitSymbol: dto.limitUnitSymbol,
          }
        : null,
    currentValue: dto.currentValue,
    currentValueIsNormalized: dto.currentValueIsNormalized,
    severityRatio: dto.severity,
    severity: parseSeverityLevel(dto.severityLevel),
    openEventCount: dto.openEventCount,
    measuredAt: dto.measuredAt ? new Date(dto.measuredAt) : null,
  }
}

export const toComplianceHeatmapPoints = (dtos: readonly ComplianceHeatmapPointDto[]): readonly ComplianceHeatmapPoint[] =>
  dtos.map(toComplianceHeatmapPoint).filter((p): p is ComplianceHeatmapPoint => p !== null)
