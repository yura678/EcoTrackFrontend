import type { Id, Result } from '@domain/shared'
import type { IedCategory } from '@domain/enterprise'

export interface IedCategoryRepository {
  listAll(): Promise<Result<readonly IedCategory[]>>
  getById(id: Id<'IedCategory'>): Promise<Result<IedCategory>>
}
