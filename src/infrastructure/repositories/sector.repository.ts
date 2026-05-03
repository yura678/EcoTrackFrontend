import type { SectorRepository } from '@application/sector/ports/SectorRepository'
import { Ok } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { Sector } from '@domain/enterprise'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'

interface SectorDto {
  readonly id: string
  readonly code: string
  readonly name: string
}

const toSector = (dto: SectorDto): Sector => ({
  id: Id<'Sector'>(dto.id),
  code: dto.code,
  name: dto.name,
})

export const sectorRepository: SectorRepository = {
  async listAll() {
    const res = await http.get<readonly SectorDto[]>('/sectors')
    const r = unwrap<readonly SectorDto[]>(res)
    return r.ok ? Ok(r.value.map(toSector)) : r
  },
  async getById(id) {
    const res = await http.get<SectorDto>(`/sectors/${id}`)
    const r = unwrap<SectorDto>(res)
    return r.ok ? Ok(toSector(r.value)) : r
  },
}
