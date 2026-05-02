import type { Id, PageResult, Result } from '@domain/shared'
import type {
  ComplianceAggregatePoint,
  ComplianceAuditResult,
  ComplianceEvent,
  ComplianceEventDetail,
  ComplianceEventStatus,
  ComplianceEventType,
  ComplianceHeatmapPoint,
  ResolutionReason,
} from '@domain/compliance'
import type { AveragingWindow } from '@domain/measurement'

export interface ComplianceHeatmapFilters {
  readonly pollutantId: Id<'Pollutant'>
}

export interface ComplianceEventsFilters {
  readonly installationId?: Id<'Installation'>
  readonly siteId?: Id<'Site'>
  readonly status?: ComplianceEventStatus
  readonly eventType?: ComplianceEventType
  readonly emissionSourceId?: Id<'EmissionSource'>
  readonly deviceId?: Id<'MonitoringDevice'>
  readonly resolutionReason?: ResolutionReason
  readonly from?: Date
  readonly to?: Date
  readonly page: number
  readonly pageSize: number
}

export interface CloseComplianceEventInput {
  readonly id: Id<'ComplianceEvent'>
  readonly reason: string
  readonly note?: string
}

export interface BulkCloseComplianceEventsInput {
  readonly ids: readonly Id<'ComplianceEvent'>[]
  readonly reason: ResolutionReason
  readonly note?: string
}

export interface BulkCloseComplianceEventsResult {
  readonly closed: readonly Id<'ComplianceEvent'>[]
  readonly failed: readonly { readonly id: string; readonly reason: string }[]
}

export interface ComplianceAuditSimulateInput {
  readonly emissionSourceId: Id<'EmissionSource'>
  readonly pollutantId: Id<'Pollutant'>
  readonly limitValue: number
  readonly limitUnitId: Id<'MeasureUnit'>
  readonly period: AveragingWindow
  readonly from: Date
  readonly to: Date
}

export interface ComplianceRepository {
  getInstallationHeatmap(
    installationId: Id<'Installation'>,
    filters: ComplianceHeatmapFilters,
  ): Promise<Result<readonly ComplianceHeatmapPoint[]>>
  getSiteHeatmap(
    siteId: Id<'Site'>,
    filters: ComplianceHeatmapFilters,
  ): Promise<Result<readonly ComplianceHeatmapPoint[]>>
  // Enterprise-wide variants — tenant resolved from the JWT, no id in the path.
  getEnterpriseHeatmap(
    filters: ComplianceHeatmapFilters,
  ): Promise<Result<readonly ComplianceHeatmapPoint[]>>
  getInstallationAggregates(
    installationId: Id<'Installation'>,
    filters: ComplianceHeatmapFilters,
  ): Promise<Result<readonly ComplianceAggregatePoint[]>>
  getSiteAggregates(
    siteId: Id<'Site'>,
    filters: ComplianceHeatmapFilters,
  ): Promise<Result<readonly ComplianceAggregatePoint[]>>
  getEnterpriseAggregates(
    filters: ComplianceHeatmapFilters,
  ): Promise<Result<readonly ComplianceAggregatePoint[]>>
  listEvents(filters: ComplianceEventsFilters): Promise<Result<PageResult<ComplianceEvent>>>
  getEventById(id: Id<'ComplianceEvent'>): Promise<Result<ComplianceEventDetail>>
  closeEvent(input: CloseComplianceEventInput): Promise<Result<ComplianceEvent>>
  bulkCloseEvents(
    input: BulkCloseComplianceEventsInput,
  ): Promise<Result<BulkCloseComplianceEventsResult>>
  reopenEvent(id: Id<'ComplianceEvent'>): Promise<Result<ComplianceEvent>>
  setInvestigating(id: Id<'ComplianceEvent'>): Promise<Result<ComplianceEvent>>
  simulateAudit(input: ComplianceAuditSimulateInput): Promise<Result<ComplianceAuditResult>>
}
