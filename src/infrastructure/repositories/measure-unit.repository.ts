import type { MeasureUnitRepository } from '@application/measure-unit/ports/MeasureUnitRepository'
import { Ok } from '@domain/shared/result'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'
import type { MeasureUnitDto } from '@infrastructure/dtos/catalog.dto'
import { toMeasureUnit } from '@infrastructure/mappers/catalog.mapper'

export const measureUnitRepository: MeasureUnitRepository = {
  async listAll() {
    const res = await http.get<readonly MeasureUnitDto[]>('/units')
    const r = unwrap<readonly MeasureUnitDto[]>(res)
    return r.ok ? Ok(r.value.map(toMeasureUnit)) : r
  },
  async getById(id) {
    const res = await http.get<MeasureUnitDto>(`/units/${id}`)
    const r = unwrap<MeasureUnitDto>(res)
    return r.ok ? Ok(toMeasureUnit(r.value)) : r
  },
}
