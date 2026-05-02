import type { Id, Result } from '@domain/shared'
import type { Sector } from '@domain/enterprise'

export interface SectorRepository {
  listAll(): Promise<Result<readonly Sector[]>>
  getById(id: Id<'Sector'>): Promise<Result<Sector>>
}
