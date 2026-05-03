import type {
  HeatmapFilters,
  HeatmapScaleFilters,
  MeasurementRepository,
  MeasurementSummary,
  MeasurementSummaryFilters,
  MeasurementsPageFilters,
  TimeSeriesFilters,
} from '@application/measurement/ports/MeasurementRepository'
import type { Id } from '@domain/shared'
import type { MeasurementQuality } from '@domain/measurement'
import { Ok } from '@domain/shared/result'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'
import { toPageResult } from '@infrastructure/mappers/page-result.mapper'
import { toMeasurement, toTimeSeriesPoint } from '@infrastructure/mappers/measurement.mapper'
import { toHeatmapPoints } from '@infrastructure/mappers/heatmap.mapper'
import type {
  HeatmapPointDto,
  MeasurementDto,
  TimeSeriesPointDto,
} from '@infrastructure/dtos/measurement.dto'
import type { PageResultDto } from '@infrastructure/dtos/common.dto'

interface MeasurementSummaryDto {
  readonly totalRows: number
  readonly validRows: number
  readonly nonRepresentativeRows: number
  readonly qualityBreakdown: Partial<Record<MeasurementQuality, number>>
  readonly minValue: number | null
  readonly avgValue: number | null
  readonly maxValue: number | null
  readonly p95Value: number | null
  readonly unitSymbol: string | null
  readonly latestWindowEnd: string | null
}

const toSummary = (dto: MeasurementSummaryDto): MeasurementSummary => ({
  totalRows: dto.totalRows,
  validRows: dto.validRows,
  nonRepresentativeRows: dto.nonRepresentativeRows,
  qualityBreakdown: dto.qualityBreakdown,
  minValue: dto.minValue,
  avgValue: dto.avgValue,
  maxValue: dto.maxValue,
  p95Value: dto.p95Value,
  unitSymbol: dto.unitSymbol,
  latestWindowEnd: dto.latestWindowEnd ? new Date(dto.latestWindowEnd) : null,
})

const toIso = (d: Date) => d.toISOString()

export const measurementRepository: MeasurementRepository = {
  async getHeatmap(filters: HeatmapFilters) {
    // New tenant-wide endpoint resolves the enterprise from the JWT and accepts an
    // optional viewport bbox so map pans/zooms trim the result set via ST_Intersects.
    const bbox = filters.bbox
      ? `${filters.bbox.minLng},${filters.bbox.minLat},${filters.bbox.maxLng},${filters.bbox.maxLat}`
      : undefined
    const res = await http.get<readonly HeatmapPointDto[]>('/emissions-heatmap', {
      params: {
        pollutantId: filters.pollutantId,
        from: toIso(filters.from),
        to: toIso(filters.to),
        aggregation: filters.aggregation,
        bbox,
        installationId: filters.installationId,
        siteId: filters.siteId,
      },
    })
    const r = unwrap<readonly HeatmapPointDto[]>(res)
    return r.ok ? Ok(toHeatmapPoints(r.value)) : r
  },

  async getHeatmapScale(filters: HeatmapScaleFilters) {
    // No bbox — scope-wide scale, stable across pan/zoom; scope matches the heatmap.
    const res = await http.get<{ scaleMax: number | null }>('/emissions-heatmap/scale', {
      params: {
        pollutantId: filters.pollutantId,
        from: toIso(filters.from),
        to: toIso(filters.to),
        aggregation: filters.aggregation,
        installationId: filters.installationId,
        siteId: filters.siteId,
      },
    })
    const r = unwrap<{ scaleMax: number | null }>(res)
    return r.ok ? Ok(r.value.scaleMax ?? null) : r
  },

  async getTimeSeries(filters: TimeSeriesFilters) {
    const res = await http.get<readonly TimeSeriesPointDto[]>('/measurements/timeseries', {
      params: {
        pollutantId: filters.pollutantId,
        emissionSourceId: filters.emissionSourceId,
        from: toIso(filters.from),
        to: toIso(filters.to),
        window: filters.window,
        aggregation: filters.aggregation,
      },
    })
    const r = unwrap<readonly TimeSeriesPointDto[]>(res)
    return r.ok ? Ok(r.value.map(toTimeSeriesPoint)) : r
  },

  async getPage(filters: MeasurementsPageFilters) {
    const res = await http.get<PageResultDto<MeasurementDto>>('/measurements', {
      params: {
        installationId: filters.installationId,
        emissionSourceId: filters.emissionSourceId,
        pollutantId: filters.pollutantId,
        window: filters.window,
        quality: filters.quality,
        from: filters.from ? toIso(filters.from) : undefined,
        to: filters.to ? toIso(filters.to) : undefined,
        sort: filters.sort,
        direction: filters.direction,
        page: filters.page,
        pageSize: filters.pageSize,
      },
    })
    const r = unwrap<PageResultDto<MeasurementDto>>(res)
    return r.ok ? Ok(toPageResult(r.value, toMeasurement)) : r
  },

  async getSummary(filters: MeasurementSummaryFilters) {
    const res = await http.get<MeasurementSummaryDto>('/measurements/summary', {
      params: {
        installationId: filters.installationId,
        emissionSourceId: filters.emissionSourceId,
        pollutantId: filters.pollutantId,
        window: filters.window,
        quality: filters.quality,
        from: filters.from ? toIso(filters.from) : undefined,
        to: filters.to ? toIso(filters.to) : undefined,
      },
    })
    const r = unwrap<MeasurementSummaryDto>(res)
    return r.ok ? Ok(toSummary(r.value)) : r
  },

  async reject(id: Id<'Measurement'>, reason: string) {
    const res = await http.put<MeasurementDto>(`/measurements/${id}/reject`, { reason })
    const r = unwrap<MeasurementDto>(res)
    return r.ok ? Ok(toMeasurement(r.value)) : r
  },
}
