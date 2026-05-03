import { Id } from '@domain/shared/id'
import type {
  ComplianceEvent,
  ComplianceEventDetail,
  ComplianceEventDeviceRef,
  ComplianceEventLimitRef,
  ComplianceEventMeasurementRef,
  ComplianceEventPollutantRef,
  ComplianceEventResolutionRef,
  ComplianceEventSourceRef,
} from '@domain/compliance'
import type {
  ComplianceEventDeviceRefDto,
  ComplianceEventDetailDto,
  ComplianceEventDto,
  ComplianceEventLimitRefDto,
  ComplianceEventMeasurementRefDto,
  ComplianceEventPollutantRefDto,
  ComplianceEventResolutionRefDto,
  ComplianceEventSourceRefDto,
} from '@infrastructure/dtos/compliance.dto'

export const toComplianceEvent = (dto: ComplianceEventDto): ComplianceEvent => ({
  id: Id<'ComplianceEvent'>(dto.id),
  eventType: dto.eventType,
  emissionSourceId: Id<'EmissionSource'>(dto.emissionSourceId),
  emissionSourceCode: dto.emissionSourceCode,
  measurementId: dto.measurementId ? Id<'Measurement'>(dto.measurementId) : null,
  limitId: dto.limitId ? Id<'Limit'>(dto.limitId) : null,
  deviceId: dto.deviceId ? Id<'MonitoringDevice'>(dto.deviceId) : null,
  deviceSerialNumber: dto.deviceSerialNumber,
  windowStart: new Date(dto.windowStart),
  windowEnd: new Date(dto.windowEnd),
  ratio: dto.ratio,
  status: dto.status,
  detectedAt: new Date(dto.detectedAt),
  closedAt: dto.closedAt ? new Date(dto.closedAt) : null,
  updatedAt: dto.updatedAt ? new Date(dto.updatedAt) : null,
  notes: dto.notes,
  isCurrentlyViolating: dto.isCurrentlyViolating,
  resolutionReason: dto.resolutionReason,
  resolutionNote: dto.resolutionNote,
  resolvedByUserId: dto.resolvedByUserId ? Id<'User'>(dto.resolvedByUserId) : null,
})

const toSourceRef = (dto: ComplianceEventSourceRefDto): ComplianceEventSourceRef => ({
  id: Id<'EmissionSource'>(dto.id),
  code: dto.code,
  kind: dto.kind,
  installationId: Id<'Installation'>(dto.installationId),
  installationName: dto.installationName,
  siteId: Id<'Site'>(dto.siteId),
  siteName: dto.siteName,
})

const toPollutantRef = (dto: ComplianceEventPollutantRefDto): ComplianceEventPollutantRef => ({
  id: Id<'Pollutant'>(dto.id),
  code: dto.code,
  name: dto.name,
  canonicalUnit: dto.canonicalUnit,
})

const toMeasurementRef = (
  dto: ComplianceEventMeasurementRefDto,
): ComplianceEventMeasurementRef => ({
  id: Id<'Measurement'>(dto.id),
  value: dto.value,
  normalizedValue: dto.normalizedValue,
  unit: dto.unit,
  windowStart: new Date(dto.windowStart),
  windowEnd: new Date(dto.windowEnd),
  window: dto.window,
  aggregation: dto.aggregation,
  validPointsCount: dto.validPointsCount,
  expectedPointsCount: dto.expectedPointsCount,
  quality: dto.quality,
  pollutant: toPollutantRef(dto.pollutant),
})

const toLimitRef = (dto: ComplianceEventLimitRefDto): ComplianceEventLimitRef => ({
  id: Id<'Limit'>(dto.id),
  value: dto.value,
  unit: dto.unit,
  period: dto.period,
  limitType: dto.limitType,
  validFrom: new Date(dto.validFrom),
  validTo: dto.validTo ? new Date(dto.validTo) : null,
  pollutant: toPollutantRef(dto.pollutant),
})

const toDeviceRef = (dto: ComplianceEventDeviceRefDto): ComplianceEventDeviceRef => ({
  id: Id<'MonitoringDevice'>(dto.id),
  model: dto.model,
  serialNumber: dto.serialNumber,
  type: dto.type,
  status: dto.status,
})

const toResolutionRef = (
  dto: ComplianceEventResolutionRefDto,
): ComplianceEventResolutionRef => ({
  reason: dto.reason,
  note: dto.note,
  resolvedByUserId: dto.resolvedByUserId ? Id<'User'>(dto.resolvedByUserId) : null,
  resolvedByDisplayName: dto.resolvedByDisplayName,
  closedAt: dto.closedAt ? new Date(dto.closedAt) : null,
})

export const toComplianceEventDetail = (dto: ComplianceEventDetailDto): ComplianceEventDetail => ({
  id: Id<'ComplianceEvent'>(dto.id),
  eventType: dto.eventType,
  status: dto.status,
  detectedAt: new Date(dto.detectedAt),
  windowStart: new Date(dto.windowStart),
  windowEnd: new Date(dto.windowEnd),
  closedAt: dto.closedAt ? new Date(dto.closedAt) : null,
  updatedAt: dto.updatedAt ? new Date(dto.updatedAt) : null,
  ratio: dto.ratio,
  notes: dto.notes,
  isCurrentlyViolating: dto.isCurrentlyViolating,
  emissionSource: toSourceRef(dto.emissionSource),
  measurement: dto.measurement ? toMeasurementRef(dto.measurement) : null,
  limit: dto.limit ? toLimitRef(dto.limit) : null,
  device: dto.device ? toDeviceRef(dto.device) : null,
  resolution: dto.resolution ? toResolutionRef(dto.resolution) : null,
})
