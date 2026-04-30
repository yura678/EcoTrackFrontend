import type { Id } from '@domain/shared'

export type CalibrationType = 'Qal2' | 'Ast' | 'Span' | 'Zero' | 'Internal'

export type CalibrationResult = 'Pass' | 'Fail'

export interface CalibrationRecord {
  readonly id: Id<'CalibrationRecord'>
  readonly deviceId: Id<'MonitoringDevice'>
  readonly type: CalibrationType
  readonly performedAt: Date
  readonly nextDueAt: Date
  readonly result: CalibrationResult
  readonly performedBy: string
  readonly certificateNumber: string | null
  readonly notes: string | null
  readonly createdAt: Date
  readonly updatedAt: Date | null
}
