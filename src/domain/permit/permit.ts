import type { Id } from '@domain/shared'
import type { MeasureUnit, Pollutant } from '@domain/emission-source'

export type PermitStatus = 'Draft' | 'Active' | 'Archived' | 'Revoked'
export type PermitType = 'Integrated' | 'Air' | 'Water'
export type LimitType = 'Concentration' | 'MassFlow' | 'AnnualLoad'

// Backend AveragingWindow enum values — distinct from the looser AveragingWindow used in
// measurement aggregation queries (Minute/Hour/Day/...), because permit limits must match
// the regulatory periods the database stores.
export type LimitPeriod =
  | 'Minute1'
  | 'Minute10'
  | 'HalfHour'
  | 'Hour1'
  | 'Hour24'
  | 'Month1'
  | 'Year1'

export interface EmissionLimit {
  readonly id: Id<'Limit'>
  readonly value: number
  readonly limitType: LimitType
  readonly period: LimitPeriod
  readonly permitId: Id<'Permit'>
  readonly unitId: Id<'MeasureUnit'>
  readonly unit: MeasureUnit | null
  readonly pollutantId: Id<'Pollutant'>
  readonly pollutant: Pollutant | null
  readonly emissionSourceId: Id<'EmissionSource'> | null
  readonly emissionSourceCode: string | null
  readonly installationId: Id<'Installation'> | null
  readonly validFrom: Date
  readonly validTo: Date | null
}

export interface Permit {
  readonly id: Id<'Permit'>
  readonly installationId: Id<'Installation'>
  readonly installationName: string | null
  readonly number: string
  readonly permitType: PermitType
  readonly status: PermitStatus
  readonly authority: string
  readonly notes: string | null
  readonly issuedAt: Date
  readonly validUntil: Date
  readonly limits: readonly EmissionLimit[]
}
