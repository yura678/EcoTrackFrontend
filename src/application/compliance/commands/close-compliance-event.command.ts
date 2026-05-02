import type { CloseComplianceEventInput, ComplianceRepository } from '../ports/ComplianceRepository'

export const closeComplianceEventCommand =
  (repo: ComplianceRepository) =>
  (input: CloseComplianceEventInput) =>
    repo.closeEvent(input)
