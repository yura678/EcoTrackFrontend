import type { Id, Result } from '@domain/shared'
import type { MeasureUnit } from '@domain/emission-source'

export interface MeasureUnitRepository {
  listAll(): Promise<Result<readonly MeasureUnit[]>>
  getById(id: Id<'MeasureUnit'>): Promise<Result<MeasureUnit>>
}
