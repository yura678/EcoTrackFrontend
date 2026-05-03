import type {
  CalibrationRecordInput,
  CalibrationRecordRepository,
} from '@application/calibration-record/ports/CalibrationRecordRepository'
import { Ok } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type {
  CalibrationRecord,
  CalibrationResult,
  CalibrationType,
} from '@domain/monitoring'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'

interface CalibrationDto {
  readonly id: string
  readonly deviceId: string
  readonly type: CalibrationType
  readonly performedAt: string
  readonly nextDueAt: string
  readonly result: CalibrationResult
  readonly performedBy: string
  readonly certificateNumber: string | null
  readonly notes: string | null
  readonly createdAt: string
  readonly updatedAt: string | null
}

const toCalibrationRecord = (dto: CalibrationDto): CalibrationRecord => ({
  id: Id<'CalibrationRecord'>(dto.id),
  deviceId: Id<'MonitoringDevice'>(dto.deviceId),
  type: dto.type,
  performedAt: new Date(dto.performedAt),
  nextDueAt: new Date(dto.nextDueAt),
  result: dto.result,
  performedBy: dto.performedBy,
  certificateNumber: dto.certificateNumber,
  notes: dto.notes,
  createdAt: new Date(dto.createdAt),
  updatedAt: dto.updatedAt ? new Date(dto.updatedAt) : null,
})

const toBody = (input: CalibrationRecordInput) => ({
  type: input.type,
  performedAt: input.performedAt.toISOString(),
  nextDueAt: input.nextDueAt.toISOString(),
  result: input.result,
  performedBy: input.performedBy,
  certificateNumber: input.certificateNumber ?? null,
  notes: input.notes ?? null,
})

export const calibrationRecordRepository: CalibrationRecordRepository = {
  async listForDevice(deviceId) {
    const res = await http.get<readonly CalibrationDto[]>(
      `/monitoring-devices/${deviceId}/calibrations`,
    )
    const r = unwrap<readonly CalibrationDto[]>(res)
    return r.ok ? Ok(r.value.map(toCalibrationRecord)) : r
  },
  async getById(id) {
    const res = await http.get<CalibrationDto>(`/calibrations/${id}`)
    const r = unwrap<CalibrationDto>(res)
    return r.ok ? Ok(toCalibrationRecord(r.value)) : r
  },
  async create(deviceId, input) {
    const res = await http.post<CalibrationDto>(
      `/monitoring-devices/${deviceId}/calibrations`,
      toBody(input),
    )
    const r = unwrap<CalibrationDto>(res)
    return r.ok ? Ok(toCalibrationRecord(r.value)) : r
  },
  async update(id, input) {
    const res = await http.put<CalibrationDto>(`/calibrations/${id}`, toBody(input))
    const r = unwrap<CalibrationDto>(res)
    return r.ok ? Ok(toCalibrationRecord(r.value)) : r
  },
}
