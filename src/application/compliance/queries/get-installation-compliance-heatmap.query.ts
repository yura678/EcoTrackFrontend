import type { Id } from '@domain/shared'
import type { ComplianceHeatmapFilters, ComplianceRepository } from '../ports/ComplianceRepository'

export const getInstallationComplianceHeatmapQuery =
  (repo: ComplianceRepository) =>
  (installationId: Id<'Installation'>, filters: ComplianceHeatmapFilters) =>
    repo.getInstallationHeatmap(installationId, filters)
