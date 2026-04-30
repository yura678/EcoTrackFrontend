import type { Id } from '@domain/shared'
import type { AveragingWindow } from '@domain/measurement'
import type { SeverityLevel } from './severity-level'

export type AggregateMetric = 'MassFlow' | 'AnnualLoad'

export interface ComplianceAggregatePoint {
  readonly installationId: Id<'Installation'>
  readonly installationName: string
  readonly metric: AggregateMetric
  readonly limitId: Id<'Limit'>
  readonly limitPeriod: AveragingWindow
  readonly limitValue: number
  readonly limitUnitSymbol: string
  // null when no source contributed to the sum (missing measurement / incompatible dimension).
  readonly aggregatedValue: number | null
  readonly severity: SeverityLevel
  readonly severityRatio: number | null
  readonly contributorSourceCount: number
  readonly derivedSourceCount: number
  readonly excludedSourceCount: number
  readonly openEventCount: number
  readonly measuredAt: Date | null
  // Centroid of the installation's geolocated sources, so the map can place one marker per
  // installation. null when the installation has no source with a location.
  readonly latitude: number | null
  readonly longitude: number | null
}
