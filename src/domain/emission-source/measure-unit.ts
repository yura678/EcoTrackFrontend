import type { Id } from '@domain/shared'
import type { MeasureUnitDimension } from './labels'

export interface MeasureUnit {
  readonly id: Id<'MeasureUnit'>
  readonly symbol: string
  readonly dimension: MeasureUnitDimension
  // Multiplier that converts a value in this unit to the dimension's canonical/base unit.
  readonly toBaseFactor: number
  readonly createdAt: Date
}
