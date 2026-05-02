import type { Id, Result } from '@domain/shared'
import type { Pollutant } from '@domain/emission-source'

export interface PollutantRepository {
  listAll(): Promise<Result<readonly Pollutant[]>>
  getById(id: Id<'Pollutant'>): Promise<Result<Pollutant>>
}
