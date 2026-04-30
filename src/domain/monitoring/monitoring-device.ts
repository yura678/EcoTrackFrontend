import type { Id } from '@domain/shared'

export type MonitoringDeviceType = 'CEMS' | 'Sampler' | 'FlowMeter'

export type DeviceStatus = 'Operational' | 'Offline' | 'Maintenance' | 'Decommissioned'

export interface MonitoringDevice {
  readonly id: Id<'MonitoringDevice'>
  readonly installationId: Id<'Installation'>
  readonly installationName: string | null
  readonly emissionSourceId: Id<'EmissionSource'> | null
  readonly emissionSourceCode: string | null
  readonly model: string
  readonly serialNumber: string
  readonly type: MonitoringDeviceType
  readonly status: DeviceStatus
  readonly installedAt: Date | null
  readonly notes: string | null
  readonly createdAt: Date
  readonly updatedAt: Date | null
}

export interface RotateIngestionSecretResult {
  readonly deviceId: Id<'MonitoringDevice'>
  readonly secret: string
}
