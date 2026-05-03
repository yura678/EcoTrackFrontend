import type { PollutantRepository } from '@application/pollutant/ports/PollutantRepository'
import { Ok } from '@domain/shared/result'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'
import type { PollutantDto } from '@infrastructure/dtos/catalog.dto'
import { toPollutant } from '@infrastructure/mappers/catalog.mapper'

export const pollutantRepository: PollutantRepository = {
  async listAll() {
    const res = await http.get<readonly PollutantDto[]>('/pollutants')
    const r = unwrap<readonly PollutantDto[]>(res)
    return r.ok ? Ok(r.value.map(toPollutant)) : r
  },
  async getById(id) {
    const res = await http.get<PollutantDto>(`/pollutants/${id}`)
    const r = unwrap<PollutantDto>(res)
    return r.ok ? Ok(toPollutant(r.value)) : r
  },
}
