import type {
  AggregationKind,
  AveragingWindow,
  MeasurementQuality,
} from '@domain/compliance/compliance-event'

export interface ComplianceHeatmapPointDto {
  readonly emissionSourceId: string
  readonly emissionSourceCode: string
  readonly installationId: string
  readonly installationName: string
  readonly latitude: number | null
  readonly longitude: number | null
  readonly limitId: string | null
  readonly limitPeriod: AveragingWindow | null
  readonly limitValue: number | null
  readonly limitUnitSymbol: string | null
  readonly currentValue: number | null
  readonly currentValueIsNormalized: boolean
  readonly severity: number | null
  readonly severityLevel: string
  readonly openEventCount: number
  readonly measuredAt: string | null
}

export interface ComplianceAuditResultDto {
  readonly from: string
  readonly to: string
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

// Wire shape mirrors the backend ComplianceAggregatePointDto verbatim (camelCase). Earlier this
// drifted (metric/aggregatedValue/severityRatio/contributorSourceCount) and every field mapped to
// undefined, crashing the popup on `.toFixed`. Keep these names in lockstep with the C# record.
export interface ComplianceAggregatePointDto {
  readonly limitId: string
  readonly installationId: string
  readonly installationName: string
  readonly limitType: LimitTypeKind
  readonly limitPeriod: AveragingWindow
  readonly limitValue: number
  readonly limitUnitSymbol: string
  readonly aggregateValue: number | null
  readonly severity: number | null
  readonly severityLevel: string
  readonly contributingSourcesCount: number
  readonly derivedSourcesCount: number
  readonly excludedSourcesCount: number
  readonly openEventCount: number
  readonly measuredAt: string | null
  readonly latitude: number | null
  readonly longitude: number | null
}

import type {
  ComplianceEventStatus,
  ComplianceEventType,
  ResolutionReason,
} from '@domain/compliance'

export interface BulkCloseComplianceEventsResultDto {
  readonly closedIds: readonly string[]
  readonly failed: readonly { readonly id: string; readonly reason: string }[]
}

export interface ComplianceEventDto {
  readonly id: string
  readonly eventType: ComplianceEventType
  readonly emissionSourceId: string
  readonly emissionSourceCode: string | null
  readonly measurementId: string | null
  readonly limitId: string | null
  readonly deviceId: string | null
  readonly deviceSerialNumber: string | null
  readonly windowStart: string
  readonly windowEnd: string
  readonly ratio: number | null
  readonly status: ComplianceEventStatus
  readonly detectedAt: string
  readonly closedAt: string | null
  readonly updatedAt: string | null
  readonly notes: string | null
  readonly isCurrentlyViolating: boolean | null
  readonly resolutionReason: ResolutionReason | null
  readonly resolutionNote: string | null
  readonly resolvedByUserId: string | null
}


export type LimitTypeKind = 'Concentration' | 'MassFlow' | 'AnnualLoad'

export type MonitoringDeviceType = 'CEMS' | 'Sampler' | 'FlowMeter'

export type DeviceStatusKind = 'Operational' | 'Offline' | 'Maintenance' | 'Decommissioned'

export type EmissionSourceKind = 'Air' | 'Water' | 'Unknown'

export interface ComplianceEventSourceRefDto {
  readonly id: string
  readonly code: string
  readonly kind: EmissionSourceKind
  readonly installationId: string
  readonly installationName: string
  readonly siteId: string
  readonly siteName: string
}

export interface ComplianceEventPollutantRefDto {
  readonly id: string
  readonly code: string
  readonly name: string
  readonly canonicalUnit: string | null
}

export interface ComplianceEventMeasurementRefDto {
  readonly id: string
  readonly value: number
  readonly normalizedValue: number | null
  readonly unit: string
  readonly windowStart: string
  readonly windowEnd: string
  readonly window: AveragingWindow
  readonly aggregation: AggregationKind
  readonly validPointsCount: number
  readonly expectedPointsCount: number
  readonly quality: MeasurementQuality
  readonly pollutant: ComplianceEventPollutantRefDto
}

export interface ComplianceEventLimitRefDto {
  readonly id: string
  readonly value: number
  readonly unit: string
  readonly period: AveragingWindow
  readonly limitType: LimitTypeKind
  readonly validFrom: string
  readonly validTo: string | null
  readonly pollutant: ComplianceEventPollutantRefDto
}

export interface ComplianceEventDeviceRefDto {
  readonly id: string
  readonly model: string
  readonly serialNumber: string
  readonly type: MonitoringDeviceType
  readonly status: DeviceStatusKind
}

export interface ComplianceEventResolutionRefDto {
  readonly reason: ResolutionReason
  readonly note: string | null
  readonly resolvedByUserId: string | null
  readonly resolvedByDisplayName: string | null
  readonly closedAt: string | null
}

export interface ComplianceEventDetailDto {
  readonly id: string
  readonly eventType: ComplianceEventType
  readonly status: ComplianceEventStatus
  readonly detectedAt: string
  readonly windowStart: string
  readonly windowEnd: string
  readonly closedAt: string | null
  readonly updatedAt: string | null
  readonly ratio: number | null
  readonly notes: string | null
  readonly isCurrentlyViolating: boolean | null
  readonly emissionSource: ComplianceEventSourceRefDto
  readonly measurement: ComplianceEventMeasurementRefDto | null
  readonly limit: ComplianceEventLimitRefDto | null
  readonly device: ComplianceEventDeviceRefDto | null
  readonly resolution: ComplianceEventResolutionRefDto | null
}
