import type { PageRequest } from '@domain/shared'

export interface PageFilters extends PageRequest {
  readonly search?: string
}

export const defaultPage: PageRequest = { page: 1, pageSize: 20 }
