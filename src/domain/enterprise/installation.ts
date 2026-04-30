import type { Id } from '@domain/shared'
import type { IedCategory } from './ied-category'

export type InstallationStatus =
  | 'Operating'
  | 'TemporarilyShutDown'
  | 'Decommissioned'
  | 'UnderConstruction'

export const INSTALLATION_STATUSES: readonly InstallationStatus[] = [
  'Operating',
  'TemporarilyShutDown',
  'Decommissioned',
  'UnderConstruction',
]

// Human-readable status labels for badges and selects.
export const INSTALLATION_STATUS_LABELS: Record<InstallationStatus, string> = {
  Operating: 'Operating',
  TemporarilyShutDown: 'Temporarily shut down',
  Decommissioned: 'Decommissioned',
  UnderConstruction: 'Under construction',
}

export interface Installation {
  readonly id: Id<'Installation'>
  readonly siteId: Id<'Site'>
  readonly name: string
  readonly iedCategoryId: Id<'IedCategory'>
  readonly iedCategory: IedCategory | null
  readonly status: InstallationStatus
  readonly createdAt: Date
  readonly updatedAt: Date | null
}
