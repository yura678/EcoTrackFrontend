import type { Id } from '@domain/shared'
import type {
  HeatmapFilters,
  HeatmapScaleFilters,
  MeasurementSummaryFilters,
  MeasurementsPageFilters,
} from '@application/measurement/ports/MeasurementRepository'

export const measurementKeys = {
  all: ['measurement'] as const,
  heatmap: (f: HeatmapFilters) =>
    [
      ...measurementKeys.all,
      'heatmap',
      f.pollutantId,
      f.from.toISOString(),
      f.to.toISOString(),
      f.aggregation,
      f.installationId ?? null,
      f.siteId ?? null,
      f.bbox
        ? `${f.bbox.minLng},${f.bbox.minLat},${f.bbox.maxLng},${f.bbox.maxLat}`
        : null,
    ] as const,
  page: (f: MeasurementsPageFilters) => [...measurementKeys.all, 'page', f] as const,
  summary: (f: MeasurementSummaryFilters) => [...measurementKeys.all, 'summary', f] as const,
  // Intentionally bbox-free — the colour scale must stay constant while the viewport changes,
  // so panning/zooming (which only varies bbox) does not invalidate this query. Scope IS part
  // of the key so each scope recomputes its own ceiling.
  heatmapScale: (f: HeatmapScaleFilters) =>
    [
      ...measurementKeys.all,
      'heatmap-scale',
      f.pollutantId,
      f.from.toISOString(),
      f.to.toISOString(),
      f.aggregation,
      f.installationId ?? null,
      f.siteId ?? null,
    ] as const,
  byId: (id: Id<'Measurement'>) => [...measurementKeys.all, 'byId', id] as const,
}

export const complianceKeys = {
  all: ['compliance'] as const,
  heatmapAll: ['compliance', 'heatmap'] as const,
  installationHeatmap: (installationId: Id<'Installation'>, pollutantId: Id<'Pollutant'>) =>
    ['compliance', 'heatmap', 'installation', installationId, pollutantId] as const,
  siteHeatmap: (siteId: Id<'Site'>, pollutantId: Id<'Pollutant'>) =>
    ['compliance', 'heatmap', 'site', siteId, pollutantId] as const,
  enterpriseHeatmap: (pollutantId: Id<'Pollutant'>) =>
    ['compliance', 'heatmap', 'enterprise', pollutantId] as const,
  installationAggregates: (installationId: Id<'Installation'>, pollutantId: Id<'Pollutant'>) =>
    ['compliance', 'aggregates', 'installation', installationId, pollutantId] as const,
  siteAggregates: (siteId: Id<'Site'>, pollutantId: Id<'Pollutant'>) =>
    ['compliance', 'aggregates', 'site', siteId, pollutantId] as const,
  enterpriseAggregates: (pollutantId: Id<'Pollutant'>) =>
    ['compliance', 'aggregates', 'enterprise', pollutantId] as const,
  eventsList: ['compliance', 'events'] as const,
}
