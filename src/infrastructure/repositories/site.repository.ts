import type { SiteInput, SiteRepository } from '@application/site/ports/SiteRepository'
import { Ok } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import { isValidCoordinates } from '@domain/shared/coordinates'
import type { Site } from '@domain/enterprise'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'

// Mirrors backend Api.Dtos.SiteDto. The backend decomposes its NetTopologySuite Point into
// separate latitude/longitude fields, then exposes elevation as a sibling. Sanitary zone is
// stored as an int? on the entity; we keep its serialization name in the DTO.
interface SiteDto {
  readonly id: string
  readonly enterpriseId: string
  readonly name: string
  readonly address: string
  readonly latitude: number | null
  readonly longitude: number | null
  readonly elevation: number | null
  readonly sanitaryZoneRadius: number | null
  readonly createdAt: string
  readonly updatedAt: string | null
  readonly deletedAt?: string | null
}

const toSite = (dto: SiteDto): Site => ({
  id: Id<'Site'>(dto.id),
  enterpriseId: Id<'Enterprise'>(dto.enterpriseId),
  name: dto.name,
  address: dto.address,
  coords:
    isValidCoordinates({ lat: dto.latitude, lng: dto.longitude }) && dto.latitude !== null && dto.longitude !== null
      ? { lat: dto.latitude, lng: dto.longitude }
      : null,
  elevation: dto.elevation,
  sanitaryZoneRadiusMeters: dto.sanitaryZoneRadius,
  createdAt: new Date(dto.createdAt),
  updatedAt: dto.updatedAt ? new Date(dto.updatedAt) : null,
  deletedAt: dto.deletedAt ? new Date(dto.deletedAt) : null,
})

const toPayload = (input: SiteInput) => ({
  name: input.name,
  address: input.address,
  latitude: input.lat,
  longitude: input.lng,
  elevation: input.elevation,
  sanitaryZoneRadius: input.sanitaryZoneRadiusMeters,
})

export const siteRepository: SiteRepository = {
  async listForEnterprise(enterpriseId, options) {
    const res = await http.get<readonly SiteDto[]>(`/enterprises/${enterpriseId}/sites`, {
      params: options?.includeDeleted ? { includeDeleted: true } : undefined,
    })
    const r = unwrap<readonly SiteDto[]>(res)
    return r.ok ? Ok(r.value.map(toSite)) : r
  },
  async getById(id, options) {
    const res = await http.get<SiteDto>(`/sites/${id}`, {
      params: options?.includeDeleted ? { includeDeleted: true } : undefined,
    })
    const r = unwrap<SiteDto>(res)
    return r.ok ? Ok(toSite(r.value)) : r
  },
  async create(input) {
    const res = await http.post<SiteDto>('/sites', { enterpriseId: input.enterpriseId, ...toPayload(input) })
    const r = unwrap<SiteDto>(res)
    return r.ok ? Ok(toSite(r.value)) : r
  },
  async update(id, input) {
    const res = await http.put<SiteDto>(`/sites/${id}`, toPayload(input))
    const r = unwrap<SiteDto>(res)
    return r.ok ? Ok(toSite(r.value)) : r
  },
  async delete(id) {
    const res = await http.delete<SiteDto>(`/sites/${id}`)
    const r = unwrap<SiteDto>(res)
    return r.ok ? Ok(toSite(r.value)) : r
  },
  async restore(id) {
    const res = await http.post<SiteDto>(`/sites/${id}/restore`)
    const r = unwrap<SiteDto>(res)
    return r.ok ? Ok(toSite(r.value)) : r
  },
}
