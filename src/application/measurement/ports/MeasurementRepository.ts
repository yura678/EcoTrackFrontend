import type { Id, PageResult, Result } from '@domain/shared'
import type {
  AggregationFunc,
  AveragingWindow,
  HeatmapPoint,
  Measurement,
  MeasurementQuality,
  TimeSeriesPoint,
} from '@domain/measurement'

export type MeasurementSort = 'WindowEnd' | 'Value' | 'DataAvailability' | 'Quality'
export type SortDirection = 'Asc' | 'Desc'

export interface HeatmapBoundingBox {
  readonly minLng: number
  readonly minLat: number
  readonly maxLng: number
  readonly maxLat: number
}

export interface HeatmapFilters {
  readonly pollutantId: Id<'Pollutant'>
  readonly from: Date
  readonly to: Date
  readonly aggregation: AggregationFunc
  readonly bbox?: HeatmapBoundingBox
  // Optional scope narrowing. Installation wins over Site; both omitted = whole tenant.
  readonly installationId?: Id<'Installation'>
  readonly siteId?: Id<'Site'>
}

// Colour-scale ceiling — same scope as the heatmap so the ceiling matches the visible set, but
// deliberately no bbox so it stays constant while the user pans/zooms the map.
export type HeatmapScaleFilters = Omit<HeatmapFilters, 'bbox'>

export interface TimeSeriesFilters {
  readonly pollutantId: Id<'Pollutant'>
  readonly emissionSourceId: Id<'EmissionSource'>
  readonly from: Date
  readonly to: Date
  readonly window: AveragingWindow
  readonly aggregation: AggregationFunc
}

export interface MeasurementsPageFilters {
  readonly installationId?: Id<'Installation'>
  readonly emissionSourceId?: Id<'EmissionSource'>
  readonly pollutantId?: Id<'Pollutant'>
  readonly window?: AveragingWindow
  readonly quality?: MeasurementQuality
  readonly from?: Date
  readonly to?: Date
  readonly sort?: MeasurementSort
  readonly direction?: SortDirection
  readonly page: number
  readonly pageSize: number
}

export type MeasurementSummaryFilters = Omit<
  MeasurementsPageFilters,
  'page' | 'pageSize' | 'sort' | 'direction'
>

export interface MeasurementSummary {
  readonly totalRows: number
  readonly validRows: number
  readonly nonRepresentativeRows: number
  readonly qualityBreakdown: Readonly<Partial<Record<MeasurementQuality, number>>>
  readonly minValue: number | null
  readonly avgValue: number | null
  readonly maxValue: number | null
  readonly p95Value: number | null
  readonly unitSymbol: string | null
  readonly latestWindowEnd: Date | null
}

export interface MeasurementRepository {
  getHeatmap(filters: HeatmapFilters): Promise<Result<readonly HeatmapPoint[]>>
  getHeatmapScale(filters: HeatmapScaleFilters): Promise<Result<number | null>>
  getTimeSeries(filters: TimeSeriesFilters): Promise<Result<readonly TimeSeriesPoint[]>>
  getPage(filters: MeasurementsPageFilters): Promise<Result<PageResult<Measurement>>>
  getSummary(filters: MeasurementSummaryFilters): Promise<Result<MeasurementSummary>>
  reject(id: Id<'Measurement'>, reason: string): Promise<Result<Measurement>>
}
