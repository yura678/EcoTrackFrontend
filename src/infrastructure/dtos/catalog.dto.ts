import type {
  MeasureUnitDimension,
  PollutantCategory,
  PollutantMedia,
} from '@domain/emission-source'

// Wire shapes for the measure-unit and pollutant catalogs. Shared by the catalog repositories
// and by every response that nests a unit/pollutant (permits, device capabilities) so the
// contract has a single source of truth and can't drift per feature.

export interface MeasureUnitDto {
  readonly id: string
  readonly symbol: string
  readonly dimension: MeasureUnitDimension
  readonly toBaseFactor: number
  readonly createdAt: string
}

export interface PollutantDto {
  readonly id: string
  readonly code: string
  readonly name: string
  readonly casNumber: string | null
  readonly category: PollutantCategory
  readonly media: PollutantMedia
  readonly defaultDimension: MeasureUnitDimension
  readonly canonicalUnitId: string
  readonly molarMass: number | null
  readonly defaultO2Reference: number | null
  readonly eprtrThresholdKgYear: number | null
  readonly createdAt: string
  readonly updatedAt: string | null
}
