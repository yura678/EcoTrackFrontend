import type { Id } from '@domain/shared'

export type ComplianceEventStatus = 'Open' | 'Investigating' | 'Closed'

export type ComplianceEventType =
  | 'LimitExceedance'
  | 'DataAvailabilityLoss'
  | 'DeviceOffline'
  | 'CalibrationFailure'
  | 'MissingMeasurement'
  | 'OutOfRangeReading'
  | 'UnenforceableLimit'

export type ResolutionReason =
  | 'SensorFault'
  | 'DataGap'
  | 'TrueExceedance'
  | 'OperatorAction'
  | 'Other'

export type AveragingWindow =
  | 'Minute1'
  | 'Minute10'
  | 'HalfHour'
  | 'Hour1'
  | 'Hour24'
  | 'Month1'
  | 'Year1'

export type AggregationKind = 'Average' | 'Max' | 'Min' | 'Sum'

export type MeasurementQuality =
  | 'Valid'
  | 'Calibration'
  | 'Maintenance'
  | 'Invalid'
  | 'Substituted'
  | 'Missing'

export type LimitTypeKind = 'Concentration' | 'MassFlow' | 'AnnualLoad'

export type MonitoringDeviceType = 'CEMS' | 'Sampler' | 'FlowMeter'

export type DeviceStatusKind = 'Operational' | 'Offline' | 'Maintenance' | 'Decommissioned'

export type EmissionSourceKind = 'Air' | 'Water' | 'Unknown'

// Mirrors backend Api.Dtos.ComplianceEventDto. `isCurrentlyViolating` is populated by the
// controller only for Open events that the violation probe checked; Closed/Investigating
// rows return null. `ratio` is observed/limit for LimitExceedance and OutOfRangeReading,
// null otherwise.
export interface ComplianceEvent {
  readonly id: Id<'ComplianceEvent'>
  readonly eventType: ComplianceEventType
  readonly emissionSourceId: Id<'EmissionSource'>
  readonly emissionSourceCode: string | null
  readonly measurementId: Id<'Measurement'> | null
  readonly limitId: Id<'Limit'> | null
  readonly deviceId: Id<'MonitoringDevice'> | null
  readonly deviceSerialNumber: string | null
  readonly windowStart: Date
  readonly windowEnd: Date
  readonly ratio: number | null
  readonly status: ComplianceEventStatus
  readonly detectedAt: Date
  readonly closedAt: Date | null
  readonly updatedAt: Date | null
  readonly notes: string | null
  readonly isCurrentlyViolating: boolean | null
  readonly resolutionReason: ResolutionReason | null
  readonly resolutionNote: string | null
  readonly resolvedByUserId: Id<'User'> | null
}

export interface ComplianceEventSourceRef {
  readonly id: Id<'EmissionSource'>
  readonly code: string
  readonly kind: EmissionSourceKind
  readonly installationId: Id<'Installation'>
  readonly installationName: string
  readonly siteId: Id<'Site'>
  readonly siteName: string
}

export interface ComplianceEventPollutantRef {
  readonly id: Id<'Pollutant'>
  readonly code: string
  readonly name: string
  readonly canonicalUnit: string | null
}

export interface ComplianceEventMeasurementRef {
  readonly id: Id<'Measurement'>
  readonly value: number
  readonly normalizedValue: number | null
  readonly unit: string
  readonly windowStart: Date
  readonly windowEnd: Date
  readonly window: AveragingWindow
  readonly aggregation: AggregationKind
  readonly validPointsCount: number
  readonly expectedPointsCount: number
  readonly quality: MeasurementQuality
  readonly pollutant: ComplianceEventPollutantRef
}

export interface ComplianceEventLimitRef {
  readonly id: Id<'Limit'>
  readonly value: number
  readonly unit: string
  readonly period: AveragingWindow
  readonly limitType: LimitTypeKind
  readonly validFrom: Date
  readonly validTo: Date | null
  readonly pollutant: ComplianceEventPollutantRef
}

export interface ComplianceEventDeviceRef {
  readonly id: Id<'MonitoringDevice'>
  readonly model: string
  readonly serialNumber: string
  readonly type: MonitoringDeviceType
  readonly status: DeviceStatusKind
}

export interface ComplianceEventResolutionRef {
  readonly reason: ResolutionReason
  readonly note: string | null
  readonly resolvedByUserId: Id<'User'> | null
  readonly resolvedByDisplayName: string | null
  readonly closedAt: Date | null
}

export interface ComplianceEventDetail {
  readonly id: Id<'ComplianceEvent'>
  readonly eventType: ComplianceEventType
  readonly status: ComplianceEventStatus
  readonly detectedAt: Date
  readonly windowStart: Date
  readonly windowEnd: Date
  readonly closedAt: Date | null
  readonly updatedAt: Date | null
  readonly ratio: number | null
  readonly notes: string | null
  readonly isCurrentlyViolating: boolean | null
  readonly emissionSource: ComplianceEventSourceRef
  readonly measurement: ComplianceEventMeasurementRef | null
  readonly limit: ComplianceEventLimitRef | null
  readonly device: ComplianceEventDeviceRef | null
  readonly resolution: ComplianceEventResolutionRef | null
}
