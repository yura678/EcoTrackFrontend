import { Id } from '@domain/shared/id'
import { parseSeverityLevel } from '@domain/compliance'
import type { ComplianceAggregatePoint } from '@domain/compliance'
import type { ComplianceAggregatePointDto } from '@infrastructure/dtos/compliance.dto'

export const toComplianceAggregate = (dto: ComplianceAggregatePointDto): ComplianceAggregatePoint => ({
  installationId: Id<'Installation'>(dto.installationId),
  installationName: dto.installationName,
  // The aggregate endpoint only returns MassFlow/AnnualLoad limits; default the (impossible)
  // Concentration case to MassFlow rather than widen the domain metric union.
  metric: dto.limitType === 'AnnualLoad' ? 'AnnualLoad' : 'MassFlow',
  limitId: Id<'Limit'>(dto.limitId),
  limitPeriod: dto.limitPeriod,
  limitValue: dto.limitValue,
  limitUnitSymbol: dto.limitUnitSymbol,
  aggregatedValue: dto.aggregateValue,
  severity: parseSeverityLevel(dto.severityLevel),
  severityRatio: dto.severity,
  contributorSourceCount: dto.contributingSourcesCount,
  derivedSourceCount: dto.derivedSourcesCount,
  excludedSourceCount: dto.excludedSourcesCount,
  openEventCount: dto.openEventCount,
  measuredAt: dto.measuredAt ? new Date(dto.measuredAt) : null,
  latitude: dto.latitude,
  longitude: dto.longitude,
})
