import type { Id } from '@domain/shared'
import type { ComplianceHeatmapFilters, ComplianceRepository } from '../ports/ComplianceRepository'

export const getSiteComplianceHeatmapQuery =
  (repo: ComplianceRepository) =>
  (siteId: Id<'Site'>, filters: ComplianceHeatmapFilters) =>
    repo.getSiteHeatmap(siteId, filters)
