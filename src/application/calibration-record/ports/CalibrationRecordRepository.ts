import type { Id, Result } from '@domain/shared'
import type { CalibrationRecord, CalibrationResult, CalibrationType } from '@domain/monitoring'

export interface CalibrationRecordInput {
  readonly type: CalibrationType
  readonly performedAt: Date
  readonly nextDueAt: Date
  readonly result: CalibrationResult
  readonly performedBy: string
  readonly certificateNumber?: string
  readonly notes?: string
}

export interface CalibrationRecordRepository {
  listForDevice(deviceId: Id<'MonitoringDevice'>): Promise<Result<readonly CalibrationRecord[]>>
  getById(id: Id<'CalibrationRecord'>): Promise<Result<CalibrationRecord>>
  create(
    deviceId: Id<'MonitoringDevice'>,
    input: CalibrationRecordInput,
  ): Promise<Result<CalibrationRecord>>
  update(
    id: Id<'CalibrationRecord'>,
    input: CalibrationRecordInput,
  ): Promise<Result<CalibrationRecord>>
}
