import type { AveragingWindow } from '@domain/measurement'

/**
 * Read-only "what-if" audit result: the outcome of simulating a hypothetical limit against
 * historical measurement_1m data over a past period, without persisting anything. Values are
 * expressed in the pollutant's canonical unit (`limitUnitSymbol`). Rates are fractions in
 * [0, 1]. Mirrors the backend ComplianceAuditResultDto exactly.
 */
export interface ComplianceAuditResult {
  readonly from: Date
  readonly to: Date
  readonly period: AveragingWindow
  readonly limitValueInBase: number
  readonly limitUnitSymbol: string
  readonly totalBuckets: number
  readonly bucketsWithData: number
  readonly exceedanceBuckets: number
  readonly maxValueInBase: number | null
  readonly avgValueInBase: number | null
  readonly maxRatio: number | null
  readonly exceedanceRate: number | null
  readonly dataAvailability: number
}
