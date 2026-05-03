import type {
  EmissionLimitInput,
  PermitInput,
  PermitRepository,
} from '@application/permit/ports/PermitRepository'
import { Ok } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { EmissionLimit, LimitPeriod, LimitType, Permit, PermitStatus, PermitType } from '@domain/permit'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'
import { toPageResult } from '@infrastructure/mappers/page-result.mapper'
import type { PageResultDto } from '@infrastructure/dtos/common.dto'
import type { MeasureUnitDto, PollutantDto } from '@infrastructure/dtos/catalog.dto'
import { toMeasureUnit, toPollutant } from '@infrastructure/mappers/catalog.mapper'

interface EmissionSourceSummaryDto {
  readonly id: string
  readonly code: string
}

interface EmissionLimitDto {
  readonly id: string
  readonly value: number
  readonly limitType: LimitType
  readonly period: LimitPeriod
  readonly permitId: string
  readonly unitId: string
  readonly unit: MeasureUnitDto | null
  readonly pollutantId: string
  readonly pollutant: PollutantDto | null
  readonly emissionSourceId: string | null
  readonly emissionSource: EmissionSourceSummaryDto | null
  readonly installationId: string | null
  readonly validFrom: string
  readonly validTo: string | null
}

interface InstallationSummaryDto {
  readonly id: string
  readonly name: string
}

interface PermitDto {
  readonly id: string
  readonly status: PermitStatus
  readonly installationId: string
  readonly installationDto: InstallationSummaryDto | null
  readonly number: string
  readonly permitType: PermitType
  readonly authority: string
  readonly notes: string | null
  readonly issuedAt: string
  readonly validUntil: string
  readonly emissionLimits: readonly EmissionLimitDto[] | null
}

const toLimit = (dto: EmissionLimitDto): EmissionLimit => ({
  id: Id<'Limit'>(dto.id),
  value: dto.value,
  limitType: dto.limitType,
  period: dto.period,
  permitId: Id<'Permit'>(dto.permitId),
  unitId: Id<'MeasureUnit'>(dto.unitId),
  unit: dto.unit ? toMeasureUnit(dto.unit) : null,
  pollutantId: Id<'Pollutant'>(dto.pollutantId),
  pollutant: dto.pollutant ? toPollutant(dto.pollutant) : null,
  emissionSourceId: dto.emissionSourceId ? Id<'EmissionSource'>(dto.emissionSourceId) : null,
  emissionSourceCode: dto.emissionSource?.code ?? null,
  installationId: dto.installationId ? Id<'Installation'>(dto.installationId) : null,
  validFrom: new Date(dto.validFrom),
  validTo: dto.validTo ? new Date(dto.validTo) : null,
})

const toPermit = (dto: PermitDto): Permit => ({
  id: Id<'Permit'>(dto.id),
  installationId: Id<'Installation'>(dto.installationId),
  installationName: dto.installationDto?.name ?? null,
  number: dto.number,
  permitType: dto.permitType,
  status: dto.status,
  authority: dto.authority,
  notes: dto.notes,
  issuedAt: new Date(dto.issuedAt),
  validUntil: new Date(dto.validUntil),
  limits: (dto.emissionLimits ?? []).map(toLimit),
})

const limitToBody = (limit: EmissionLimitInput) => ({
  id: limit.id ?? undefined,
  value: limit.value,
  limitType: limit.limitType,
  period: limit.period,
  pollutantId: limit.pollutantId,
  unitId: limit.unitId,
  emissionSourceId: limit.emissionSourceId ?? null,
  installationId: limit.installationId ?? null,
  validFrom: limit.validFrom.toISOString(),
  validTo: limit.validTo ? limit.validTo.toISOString() : null,
})

const permitToBody = (input: PermitInput) => ({
  number: input.number,
  permitType: input.permitType,
  authority: input.authority,
  notes: input.notes ?? null,
  issuedAt: input.issuedAt.toISOString(),
  validUntil: input.validUntil.toISOString(),
  emissionLimits: input.limits.map(limitToBody),
})

export const permitRepository: PermitRepository = {
  async getPage(filters) {
    const res = await http.get<PageResultDto<PermitDto>>(
      `/installations/${filters.installationId}/permits`,
      {
        params: {
          page: filters.page,
          pageSize: filters.pageSize,
          from: filters.from ? filters.from.toISOString() : undefined,
          to: filters.to ? filters.to.toISOString() : undefined,
        },
      },
    )
    const r = unwrap<PageResultDto<PermitDto>>(res)
    return r.ok ? Ok(toPageResult(r.value, toPermit)) : r
  },
  async getById(id) {
    const res = await http.get<PermitDto>(`/permits/${id}`)
    const r = unwrap<PermitDto>(res)
    return r.ok ? Ok(toPermit(r.value)) : r
  },
  async create(installationId, input) {
    const res = await http.post<PermitDto>(
      `/installations/${installationId}/permits`,
      permitToBody(input),
    )
    const r = unwrap<PermitDto>(res)
    return r.ok ? Ok(toPermit(r.value)) : r
  },
  async update(id, input) {
    const res = await http.put<PermitDto>(`/permits/${id}`, permitToBody(input))
    const r = unwrap<PermitDto>(res)
    return r.ok ? Ok(toPermit(r.value)) : r
  },
  async archive(id) {
    const res = await http.patch<PermitDto>(`/permits/${id}/archive`)
    const r = unwrap<PermitDto>(res)
    return r.ok ? Ok(toPermit(r.value)) : r
  },
  async activate(id) {
    const res = await http.patch<PermitDto>(`/permits/${id}/activate`)
    const r = unwrap<PermitDto>(res)
    return r.ok ? Ok(toPermit(r.value)) : r
  },
  async revoke(id) {
    const res = await http.patch<PermitDto>(`/permits/${id}/revoke`)
    const r = unwrap<PermitDto>(res)
    return r.ok ? Ok(toPermit(r.value)) : r
  },
  async delete(id) {
    const res = await http.delete<PermitDto>(`/permits/${id}`)
    const r = unwrap<PermitDto>(res)
    return r.ok ? Ok(toPermit(r.value)) : r
  },
}
