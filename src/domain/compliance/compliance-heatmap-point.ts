import type { Coordinates, Id } from '@domain/shared'
import type { AveragingWindow } from '@domain/measurement'
import type { SeverityLevel } from './severity-level'

export interface ComplianceHeatmapLimit {
  readonly id: Id<'Limit'>
  readonly period: AveragingWindow
  readonly value: number
  readonly unitSymbol: string
}

export interface ComplianceHeatmapPoint {
  readonly emissionSourceId: Id<'EmissionSource'>
  readonly emissionSourceCode: string
  readonly installationId: Id<'Installation'>
  readonly installationName: string
  readonly coords: Coordinates
  readonly limit: ComplianceHeatmapLimit | null
  readonly currentValue: number | null
  readonly currentValueIsNormalized: boolean
  readonly severityRatio: number | null
  readonly severity: SeverityLevel
  readonly openEventCount: number
  readonly measuredAt: Date | null
}
