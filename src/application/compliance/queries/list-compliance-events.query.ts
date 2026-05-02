import type { ComplianceEventsFilters, ComplianceRepository } from '../ports/ComplianceRepository'

export const listComplianceEventsQuery =
  (repo: ComplianceRepository) =>
  (filters: ComplianceEventsFilters) =>
    repo.listEvents(filters)
