import type { HeatmapFilters, MeasurementRepository } from '../ports/MeasurementRepository'

export const getPollutantHeatmapQuery =
  (repo: MeasurementRepository) =>
  (filters: HeatmapFilters) =>
    repo.getHeatmap(filters)
