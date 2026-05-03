import type {
  CreateEnterpriseInput,
  EnterpriseRepository,
  UpdateEnterpriseInput,
} from '@application/enterprise/ports/EnterpriseRepository'
import { Ok } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { Enterprise, EnterpriseStatus, RiskGroup, Sector } from '@domain/enterprise'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'
import { toPageResult } from '@infrastructure/mappers/page-result.mapper'
import type { PageResultDto } from '@infrastructure/dtos/common.dto'

interface SectorDto {
  readonly id: string
  readonly code: string
  readonly name: string
}

interface EnterpriseDto {
  readonly id: string
  readonly name: string
  readonly edrpou: string
  readonly riskGroup: RiskGroup
  readonly address: string
  readonly sectorId: string
  readonly sector: SectorDto | null
  readonly status: EnterpriseStatus
  readonly approvalDecisionAt: string | null
  readonly approvalDecisionByUserId: string | null
  readonly rejectionReason: string | null
  readonly createdAt: string
  readonly updatedAt: string | null
  readonly deletedAt?: string | null
}

const toSector = (dto: SectorDto): Sector => ({
  id: Id<'Sector'>(dto.id),
  code: dto.code,
  name: dto.name,
})

const toEnterprise = (dto: EnterpriseDto): Enterprise => ({
  id: Id<'Enterprise'>(dto.id),
  name: dto.name,
  edrpou: dto.edrpou,
  riskGroup: dto.riskGroup,
  address: dto.address,
  sectorId: Id<'Sector'>(dto.sectorId),
  sector: dto.sector ? toSector(dto.sector) : null,
  status: dto.status,
  approvalDecisionAt: dto.approvalDecisionAt ? new Date(dto.approvalDecisionAt) : null,
  rejectionReason: dto.rejectionReason,
  createdAt: new Date(dto.createdAt),
  updatedAt: dto.updatedAt ? new Date(dto.updatedAt) : null,
  deletedAt: dto.deletedAt ? new Date(dto.deletedAt) : null,
})

const toUpdateBody = (input: UpdateEnterpriseInput) => ({
  name: input.name,
  address: input.address,
  riskGroup: input.riskGroup,
  sectorId: input.sectorId,
})

export const enterpriseRepository: EnterpriseRepository = {
  async getPage(page) {
    const res = await http.get<PageResultDto<EnterpriseDto>>('/enterprises', { params: page })
    const r = unwrap<PageResultDto<EnterpriseDto>>(res)
    return r.ok ? Ok(toPageResult(r.value, toEnterprise)) : r
  },
  async getById(id, includeSites) {
    const res = await http.get<EnterpriseDto>(`/enterprises/${id}`, {
      params: { includeSites: includeSites ?? undefined },
    })
    const r = unwrap<EnterpriseDto>(res)
    return r.ok ? Ok(toEnterprise(r.value)) : r
  },
  async getByEdrpou(edrpou) {
    const res = await http.get<EnterpriseDto>(`/enterprises/${edrpou}`)
    const r = unwrap<EnterpriseDto>(res)
    return r.ok ? Ok(toEnterprise(r.value)) : r
  },
  async getCurrent() {
    const res = await http.get<EnterpriseDto>('/enterprises/me')
    const r = unwrap<EnterpriseDto>(res)
    return r.ok ? Ok(toEnterprise(r.value)) : r
  },
  async create(input: CreateEnterpriseInput) {
    const res = await http.post<EnterpriseDto>('/enterprises', input)
    const r = unwrap<EnterpriseDto>(res)
    return r.ok ? Ok(toEnterprise(r.value)) : r
  },
  async update(id, input) {
    const res = await http.put<EnterpriseDto>(`/enterprises/${id}`, toUpdateBody(input))
    const r = unwrap<EnterpriseDto>(res)
    return r.ok ? Ok(toEnterprise(r.value)) : r
  },
  async delete(id) {
    const res = await http.delete<EnterpriseDto>(`/enterprises/${id}`)
    const r = unwrap<EnterpriseDto>(res)
    return r.ok ? Ok(toEnterprise(r.value)) : r
  },
  async restore(id) {
    const res = await http.post<EnterpriseDto>(`/enterprises/${id}/restore`)
    const r = unwrap<EnterpriseDto>(res)
    return r.ok ? Ok(toEnterprise(r.value)) : r
  },
  async getPending(page) {
    const res = await http.get<PageResultDto<EnterpriseDto>>('/enterprises/pending', { params: page })
    const r = unwrap<PageResultDto<EnterpriseDto>>(res)
    return r.ok ? Ok(toPageResult(r.value, toEnterprise)) : r
  },
  async approve(id) {
    const res = await http.post<EnterpriseDto>(`/enterprises/${id}/approve`)
    const r = unwrap<EnterpriseDto>(res)
    return r.ok ? Ok(toEnterprise(r.value)) : r
  },
  async reject(id, reason) {
    const res = await http.post<EnterpriseDto>(`/enterprises/${id}/reject`, { reason })
    const r = unwrap<EnterpriseDto>(res)
    return r.ok ? Ok(toEnterprise(r.value)) : r
  },
}
