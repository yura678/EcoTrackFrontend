import type { IedCategoryRepository } from '@application/ied-category/ports/IedCategoryRepository'
import { Ok } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { IedCategory } from '@domain/enterprise'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'

interface IedCategoryDto {
  readonly id: string
  readonly code: string
  readonly description: string | null
}

const toIedCategory = (dto: IedCategoryDto): IedCategory => ({
  id: Id<'IedCategory'>(dto.id),
  code: dto.code,
  description: dto.description,
})

export const iedCategoryRepository: IedCategoryRepository = {
  async listAll() {
    const res = await http.get<readonly IedCategoryDto[]>('/iedCategories')
    const r = unwrap<readonly IedCategoryDto[]>(res)
    return r.ok ? Ok(r.value.map(toIedCategory)) : r
  },
  async getById(id) {
    const res = await http.get<IedCategoryDto>(`/iedCategories/${id}`)
    const r = unwrap<IedCategoryDto>(res)
    return r.ok ? Ok(toIedCategory(r.value)) : r
  },
}
