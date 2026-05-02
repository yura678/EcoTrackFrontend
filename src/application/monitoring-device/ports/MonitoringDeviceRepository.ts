import type { Id, PageResult, Result } from '@domain/shared'
import type {
  DeviceStatus,
  MonitoringDevice,
  MonitoringDeviceType,
  RotateIngestionSecretResult,
} from '@domain/monitoring'

export interface CreateMonitoringDeviceInput {
  readonly model: string
  readonly serialNumber: string
  readonly type: MonitoringDeviceType
  readonly status: DeviceStatus
  readonly notes?: string
  readonly emissionSourceId?: Id<'EmissionSource'>
}

export interface UpdateMonitoringDeviceInput {
  readonly status: DeviceStatus
  readonly notes?: string
  readonly emissionSourceId?: Id<'EmissionSource'>
}

export interface MonitoringDeviceRepository {
  getPage(
    installationId: Id<'Installation'>,
    page: number,
    pageSize: number,
  ): Promise<Result<PageResult<MonitoringDevice>>>
  getById(id: Id<'MonitoringDevice'>): Promise<Result<MonitoringDevice>>
  create(
    installationId: Id<'Installation'>,
    input: CreateMonitoringDeviceInput,
  ): Promise<Result<MonitoringDevice>>
  update(
    id: Id<'MonitoringDevice'>,
    input: UpdateMonitoringDeviceInput,
  ): Promise<Result<MonitoringDevice>>
  delete(id: Id<'MonitoringDevice'>): Promise<Result<MonitoringDevice>>
  rotateIngestionSecret(
    id: Id<'MonitoringDevice'>,
  ): Promise<Result<RotateIngestionSecretResult>>
}
