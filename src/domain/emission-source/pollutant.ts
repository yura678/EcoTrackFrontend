import type { Id } from '@domain/shared'
import type { MeasureUnitDimension, PollutantCategory, PollutantMedia } from './labels'

export interface Pollutant {
  readonly id: Id<'Pollutant'>
  readonly code: string
  readonly name: string
  readonly casNumber: string | null
  readonly category: PollutantCategory
  readonly media: PollutantMedia
  readonly defaultDimension: MeasureUnitDimension
  readonly canonicalUnitId: Id<'MeasureUnit'>
  // g/mol — enables ppm ↔ mg/m³ conversion; null for particulates/condensed phases.
  readonly molarMass: number | null
  // % O₂ reference level for combustion sources; null when not applicable.
  readonly defaultO2Reference: number | null
  // kg/year E-PRTR reporting threshold; null when the pollutant isn't E-PRTR reportable.
  readonly eprtrThresholdKgYear: number | null
  readonly createdAt: Date
  readonly updatedAt: Date | null
}
