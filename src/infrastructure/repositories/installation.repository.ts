import type {
  InstallationCreateInput,
  InstallationRepository,
  InstallationUpdateInput,
} from '@application/installation/ports/InstallationRepository'
import { Ok } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { IedCategory, Installation, InstallationStatus } from '@domain/enterprise'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'

// Backend Api.Dtos.InstallationDto. `category` is the nested IedCategory when the controller
// chooses to project it; `emissions` only present when includeEmissionSources=true (we don't
// model that here — the Installation Hub fetches sources via emissionSourceRepository.getPage).
interface IedCategoryDto {
  readonly id: string
  readonly code: string
  readonly description: string | null
}
interface InstallationDto {
  readonly id: string
  readonly name: string
  readonly iedCategoryId: string
  readonly category: IedCategoryDto | null
  readonly siteId: string
  readonly status: InstallationStatus
  readonly createdAt: string
  readonly updatedAt: string | null
}

const toIedCategory = (dto: IedCategoryDto): IedCategory => ({
  id: Id<'IedCategory'>(dto.id),
  code: dto.code,
  description: dto.description,
})

const toInstallation = (dto: InstallationDto): Installation => ({
  id: Id<'Installation'>(dto.id),
  siteId: Id<'Site'>(dto.siteId),
  name: dto.name,
  iedCategoryId: Id<'IedCategory'>(dto.iedCategoryId),
  iedCategory: dto.category ? toIedCategory(dto.category) : null,
  status: dto.status,
  createdAt: new Date(dto.createdAt),
  updatedAt: dto.updatedAt ? new Date(dto.updatedAt) : null,
})

export const installationRepository: InstallationRepository = {
  async listForSite(siteId) {
    const res = await http.get<readonly InstallationDto[]>(`/sites/${siteId}/installations`)
    const r = unwrap<readonly InstallationDto[]>(res)
    return r.ok ? Ok(r.value.map(toInstallation)) : r
  },
  async getById(id, includeEmissionSources) {
    const res = await http.get<InstallationDto>(`/installations/${id}`, {
      params: { includeEmissionSources: includeEmissionSources ?? undefined },
    })
    const r = unwrap<InstallationDto>(res)
    return r.ok ? Ok(toInstallation(r.value)) : r
  },
  async create(input: InstallationCreateInput) {
    const res = await http.post<InstallationDto>('/installations', {
      siteId: input.siteId,
      name: input.name,
      iedCategoryId: input.iedCategoryId,
      status: input.status,
    })
    const r = unwrap<InstallationDto>(res)
    return r.ok ? Ok(toInstallation(r.value)) : r
  },
  async update(id, input: InstallationUpdateInput) {
    const res = await http.put<InstallationDto>(`/installations/${id}`, {
      name: input.name,
      iedCategoryId: input.iedCategoryId,
    })
    const r = unwrap<InstallationDto>(res)
    return r.ok ? Ok(toInstallation(r.value)) : r
  },
  async setStatus(id, status) {
    const res = await http.patch<InstallationDto>(`/installations/${id}`, { status })
    const r = unwrap<InstallationDto>(res)
    return r.ok ? Ok(toInstallation(r.value)) : r
  },
}
