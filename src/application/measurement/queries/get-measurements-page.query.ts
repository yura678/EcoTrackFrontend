import type { MeasurementRepository, MeasurementsPageFilters } from '../ports/MeasurementRepository'

export const getMeasurementsPageQuery =
  (repo: MeasurementRepository) =>
  (filters: MeasurementsPageFilters) =>
    repo.getPage(filters)
