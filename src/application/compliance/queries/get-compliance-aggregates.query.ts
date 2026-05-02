import type { Id } from '@domain/shared'
import type { ComplianceHeatmapFilters, ComplianceRepository } from '../ports/ComplianceRepository'

export const getInstallationAggregatesQuery =
  (repo: ComplianceRepository) =>
  (installationId: Id<'Installation'>, filters: ComplianceHeatmapFilters) =>
    repo.getInstallationAggregates(installationId, filters)

export const getSiteAggregatesQuery =
  (repo: ComplianceRepository) =>
  (siteId: Id<'Site'>, filters: ComplianceHeatmapFilters) =>
    repo.getSiteAggregates(siteId, filters)
