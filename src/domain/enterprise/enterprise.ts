import type { Id } from '@domain/shared'
import type { Sector } from './sector'

export type EnterpriseStatus = 'Pending' | 'Active' | 'Rejected' | 'Suspended'

export type RiskGroup = 'None' | 'Minor' | 'Average' | 'High'

export interface Enterprise {
  readonly id: Id<'Enterprise'>
  readonly name: string
  readonly edrpou: string
  readonly riskGroup: RiskGroup
  readonly address: string
  readonly sectorId: Id<'Sector'>
  readonly sector: Sector | null
  readonly status: EnterpriseStatus
  readonly approvalDecisionAt: Date | null
  readonly rejectionReason: string | null
  readonly createdAt: Date
  readonly updatedAt: Date | null
  readonly deletedAt: Date | null
}
