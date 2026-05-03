import type {
  BulkCloseComplianceEventsInput,
  CloseComplianceEventInput,
  ComplianceAuditSimulateInput,
  ComplianceEventsFilters,
  ComplianceHeatmapFilters,
  ComplianceRepository,
} from '@application/compliance/ports/ComplianceRepository'
import type { Id } from '@domain/shared'
import { Id as IdOf } from '@domain/shared/id'
import { Ok } from '@domain/shared/result'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'
import { toPageResult } from '@infrastructure/mappers/page-result.mapper'
import { toComplianceHeatmapPoints } from '@infrastructure/mappers/compliance-heatmap.mapper'
import { toComplianceAggregate } from '@infrastructure/mappers/compliance-aggregate.mapper'
import {
  toComplianceEvent,
  toComplianceEventDetail,
} from '@infrastructure/mappers/compliance-event.mapper'
import type {
  BulkCloseComplianceEventsResultDto,
  ComplianceAggregatePointDto,
  ComplianceAuditResultDto,
  ComplianceEventDetailDto,
  ComplianceEventDto,
  ComplianceHeatmapPointDto,
} from '@infrastructure/dtos/compliance.dto'
import type { PageResultDto } from '@infrastructure/dtos/common.dto'

const toIso = (d: Date) => d.toISOString()

export const complianceRepository: ComplianceRepository = {
  async getInstallationHeatmap(installationId, filters) {
    const res = await http.get<readonly ComplianceHeatmapPointDto[]>(
      `/installations/${installationId}/compliance-heatmap`,
      { params: { pollutantId: filters.pollutantId } },
    )
    const r = unwrap<readonly ComplianceHeatmapPointDto[]>(res)
    return r.ok ? Ok(toComplianceHeatmapPoints(r.value)) : r
  },

  async getSiteHeatmap(siteId, filters) {
    const res = await http.get<readonly ComplianceHeatmapPointDto[]>(
      `/sites/${siteId}/compliance-heatmap`,
      { params: { pollutantId: filters.pollutantId } },
    )
    const r = unwrap<readonly ComplianceHeatmapPointDto[]>(res)
    return r.ok ? Ok(toComplianceHeatmapPoints(r.value)) : r
  },

  async getEnterpriseHeatmap(filters) {
    const res = await http.get<readonly ComplianceHeatmapPointDto[]>('/compliance-heatmap', {
      params: { pollutantId: filters.pollutantId },
    })
    const r = unwrap<readonly ComplianceHeatmapPointDto[]>(res)
    return r.ok ? Ok(toComplianceHeatmapPoints(r.value)) : r
  },

  async getInstallationAggregates(installationId, filters: ComplianceHeatmapFilters) {
    const res = await http.get<readonly ComplianceAggregatePointDto[]>(
      `/installations/${installationId}/compliance-aggregates`,
      { params: { pollutantId: filters.pollutantId } },
    )
    const r = unwrap<readonly ComplianceAggregatePointDto[]>(res)
    return r.ok ? Ok(r.value.map(toComplianceAggregate)) : r
  },

  async getSiteAggregates(siteId, filters: ComplianceHeatmapFilters) {
    const res = await http.get<readonly ComplianceAggregatePointDto[]>(
      `/sites/${siteId}/compliance-aggregates`,
      { params: { pollutantId: filters.pollutantId } },
    )
    const r = unwrap<readonly ComplianceAggregatePointDto[]>(res)
    return r.ok ? Ok(r.value.map(toComplianceAggregate)) : r
  },

  async getEnterpriseAggregates(filters: ComplianceHeatmapFilters) {
    const res = await http.get<readonly ComplianceAggregatePointDto[]>('/compliance-aggregates', {
      params: { pollutantId: filters.pollutantId },
    })
    const r = unwrap<readonly ComplianceAggregatePointDto[]>(res)
    return r.ok ? Ok(r.value.map(toComplianceAggregate)) : r
  },

  async listEvents(filters: ComplianceEventsFilters) {
    const path = filters.installationId
      ? `/installations/${filters.installationId}/compliance-events`
      : filters.siteId
        ? `/sites/${filters.siteId}/compliance-events`
        : '/compliance-events'
    const res = await http.get<PageResultDto<ComplianceEventDto>>(path, {
      params: {
        status: filters.status,
        eventType: filters.eventType,
        emissionSourceId: filters.emissionSourceId,
        deviceId: filters.deviceId,
        resolutionReason: filters.resolutionReason,
        from: filters.from ? toIso(filters.from) : undefined,
        to: filters.to ? toIso(filters.to) : undefined,
        page: filters.page,
        pageSize: filters.pageSize,
      },
    })
    const r = unwrap<PageResultDto<ComplianceEventDto>>(res)
    return r.ok ? Ok(toPageResult(r.value, toComplianceEvent)) : r
  },

  async getEventById(id: Id<'ComplianceEvent'>) {
    const res = await http.get<ComplianceEventDetailDto>(`/compliance-events/${id}`)
    const r = unwrap<ComplianceEventDetailDto>(res)
    return r.ok ? Ok(toComplianceEventDetail(r.value)) : r
  },

  async closeEvent(input: CloseComplianceEventInput) {
    const res = await http.patch<ComplianceEventDto>(`/compliance-events/${input.id}/close`, {
      reason: input.reason,
      note: input.note,
    })
    const r = unwrap<ComplianceEventDto>(res)
    return r.ok ? Ok(toComplianceEvent(r.value)) : r
  },

  async bulkCloseEvents(input: BulkCloseComplianceEventsInput) {
    const res = await http.post<BulkCloseComplianceEventsResultDto>('/compliance-events/bulk-close', {
      ids: input.ids,
      reason: input.reason,
      note: input.note,
    })
    const r = unwrap<BulkCloseComplianceEventsResultDto>(res)
    return r.ok
      ? Ok({
          closed: r.value.closedIds.map((id) => IdOf<'ComplianceEvent'>(id)),
          failed: r.value.failed,
        })
      : r
  },

  async reopenEvent(id: Id<'ComplianceEvent'>) {
    const res = await http.patch<ComplianceEventDto>(`/compliance-events/${id}/reopen`)
    const r = unwrap<ComplianceEventDto>(res)
    return r.ok ? Ok(toComplianceEvent(r.value)) : r
  },

  async setInvestigating(id: Id<'ComplianceEvent'>) {
    const res = await http.patch<ComplianceEventDto>(`/compliance-events/${id}/investigating`)
    const r = unwrap<ComplianceEventDto>(res)
    return r.ok ? Ok(toComplianceEvent(r.value)) : r
  },

  async simulateAudit(input: ComplianceAuditSimulateInput) {
    const res = await http.get<ComplianceAuditResultDto>('/compliance-audit/simulate', {
      params: {
        emissionSourceId: input.emissionSourceId,
        pollutantId: input.pollutantId,
        limitValue: input.limitValue,
        limitUnitId: input.limitUnitId,
        period: input.period,
        from: toIso(input.from),
        to: toIso(input.to),
      },
    })
    const r = unwrap<ComplianceAuditResultDto>(res)
    return r.ok
      ? Ok({
          from: new Date(r.value.from),
          to: new Date(r.value.to),
          period: r.value.period,
          limitValueInBase: r.value.limitValueInBase,
          limitUnitSymbol: r.value.limitUnitSymbol,
          totalBuckets: r.value.totalBuckets,
          bucketsWithData: r.value.bucketsWithData,
          exceedanceBuckets: r.value.exceedanceBuckets,
          maxValueInBase: r.value.maxValueInBase,
          avgValueInBase: r.value.avgValueInBase,
          maxRatio: r.value.maxRatio,
          exceedanceRate: r.value.exceedanceRate,
          dataAvailability: r.value.dataAvailability,
        })
      : r
  },
}
