import type {
  CreateMonitoringDeviceInput,
  MonitoringDeviceRepository,
  UpdateMonitoringDeviceInput,
} from '@application/monitoring-device/ports/MonitoringDeviceRepository'
import { Ok } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type {
  DeviceStatus,
  MonitoringDevice,
  MonitoringDeviceType,
  RotateIngestionSecretResult,
} from '@domain/monitoring'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'
import { toPageResult } from '@infrastructure/mappers/page-result.mapper'
import type { PageResultDto } from '@infrastructure/dtos/common.dto'

interface InstallationSummaryDto {
  readonly id: string
  readonly name: string
}

interface EmissionSourceSummaryDto {
  readonly id: string
  readonly code: string
}

interface MonitoringDeviceDto {
  readonly id: string
  readonly emissionSourceId: string | null
  readonly emissionSourceDto: EmissionSourceSummaryDto | null
  readonly installationId: string
  readonly installationDto: InstallationSummaryDto | null
  readonly model: string
  readonly serialNumber: string
  readonly type: MonitoringDeviceType
  readonly installedAt: string | null
  readonly status: DeviceStatus
  readonly createdAt: string
  readonly updatedAt: string | null
  readonly notes: string | null
}

const toMonitoringDevice = (dto: MonitoringDeviceDto): MonitoringDevice => ({
  id: Id<'MonitoringDevice'>(dto.id),
  installationId: Id<'Installation'>(dto.installationId),
  installationName: dto.installationDto?.name ?? null,
  emissionSourceId: dto.emissionSourceId ? Id<'EmissionSource'>(dto.emissionSourceId) : null,
  emissionSourceCode: dto.emissionSourceDto?.code ?? null,
  model: dto.model,
  serialNumber: dto.serialNumber,
  type: dto.type,
  status: dto.status,
  installedAt: dto.installedAt ? new Date(dto.installedAt) : null,
  notes: dto.notes,
  createdAt: new Date(dto.createdAt),
  updatedAt: dto.updatedAt ? new Date(dto.updatedAt) : null,
})

const toCreateBody = (input: CreateMonitoringDeviceInput) => ({
  emissionSourceId: input.emissionSourceId ?? null,
  model: input.model,
  serialNumber: input.serialNumber,
  type: input.type,
  status: input.status,
  notes: input.notes ?? null,
})

const toUpdateBody = (input: UpdateMonitoringDeviceInput) => ({
  emissionSourceId: input.emissionSourceId ?? null,
  status: input.status,
  notes: input.notes ?? null,
})

interface RotateSecretDto {
  readonly deviceId: string
  readonly secret: string
}

const toRotateResult = (dto: RotateSecretDto): RotateIngestionSecretResult => ({
  deviceId: Id<'MonitoringDevice'>(dto.deviceId),
  secret: dto.secret,
})

export const monitoringDeviceRepository: MonitoringDeviceRepository = {
  async getPage(installationId, page, pageSize) {
    const res = await http.get<PageResultDto<MonitoringDeviceDto>>(
      `/installations/${installationId}/monitoring-devices`,
      { params: { page, pageSize } },
    )
    const r = unwrap<PageResultDto<MonitoringDeviceDto>>(res)
    return r.ok ? Ok(toPageResult(r.value, toMonitoringDevice)) : r
  },
  async getById(id) {
    const res = await http.get<MonitoringDeviceDto>(`/monitoring-devices/${id}`)
    const r = unwrap<MonitoringDeviceDto>(res)
    return r.ok ? Ok(toMonitoringDevice(r.value)) : r
  },
  async create(installationId, input) {
    const res = await http.post<MonitoringDeviceDto>(
      `/installations/${installationId}/monitoring-devices`,
      toCreateBody(input),
    )
    const r = unwrap<MonitoringDeviceDto>(res)
    return r.ok ? Ok(toMonitoringDevice(r.value)) : r
  },
  async update(id, input) {
    const res = await http.put<MonitoringDeviceDto>(
      `/monitoring-devices/${id}`,
      toUpdateBody(input),
    )
    const r = unwrap<MonitoringDeviceDto>(res)
    return r.ok ? Ok(toMonitoringDevice(r.value)) : r
  },
  async delete(id) {
    const res = await http.delete<MonitoringDeviceDto>(`/monitoring-devices/${id}`)
    const r = unwrap<MonitoringDeviceDto>(res)
    return r.ok ? Ok(toMonitoringDevice(r.value)) : r
  },
  async rotateIngestionSecret(id) {
    const res = await http.post<RotateSecretDto>(
      `/monitoring-devices/${id}/rotate-ingestion-secret`,
    )
    const r = unwrap<RotateSecretDto>(res)
    return r.ok ? Ok(toRotateResult(r.value)) : r
  },
}
