export interface PageResult<T> {
  readonly items: readonly T[]
  readonly totalCount: number
  readonly page: number
  readonly pageSize: number
}

export interface PageRequest {
  readonly page: number
  readonly pageSize: number
}

export const DEFAULT_PAGE_SIZE = 20
