import type { ProfileRepository } from '@application/profile/ports/ProfileRepository'
import { Ok } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type {
  LoginHistoryEntry,
  LoginMethod,
  LoginOutcome,
  SessionInfo,
} from '@domain/auth'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'
import { toPageResult } from '@infrastructure/mappers/page-result.mapper'
import { toMyProfileInfo } from '@infrastructure/mappers/auth.mapper'
import type { MyProfileInfoDto } from '@infrastructure/dtos/auth.dto'
import type { PageResultDto } from '@infrastructure/dtos/common.dto'

interface SessionDto {
  readonly id: string
  readonly enterpriseId: string | null
  readonly enterpriseName: string | null
  readonly createdAt: string
  readonly expiresAt: string
}

interface LoginEntryDto {
  readonly id: string
  readonly occurredAt: string
  readonly method: LoginMethod
  readonly outcome: LoginOutcome
  readonly ipAddress: string | null
  readonly userAgent: string | null
}

const toSession = (dto: SessionDto): SessionInfo => ({
  id: Id<'Session'>(dto.id),
  enterpriseId: dto.enterpriseId ? Id<'Enterprise'>(dto.enterpriseId) : null,
  enterpriseName: dto.enterpriseName,
  createdAt: new Date(dto.createdAt),
  expiresAt: new Date(dto.expiresAt),
})

const toEntry = (dto: LoginEntryDto): LoginHistoryEntry => ({
  id: Id<'LoginEntry'>(dto.id),
  occurredAt: new Date(dto.occurredAt),
  method: dto.method,
  outcome: dto.outcome,
  ipAddress: dto.ipAddress,
  userAgent: dto.userAgent,
})

export const profileRepository: ProfileRepository = {
  async getMyProfile() {
    const res = await http.get<MyProfileInfoDto>('/profile/me')
    const r = unwrap<MyProfileInfoDto>(res)
    return r.ok ? Ok(toMyProfileInfo(r.value)) : r
  },
  async updateMyProfile(input) {
    const res = await http.patch<MyProfileInfoDto>('/profile/me', input)
    const r = unwrap<MyProfileInfoDto>(res)
    return r.ok ? Ok(toMyProfileInfo(r.value)) : r
  },
  async changePassword(input) {
    const res = await http.post('/profile/change-password', input)
    return unwrap<void>(res)
  },
  async getMySessions() {
    const res = await http.get<readonly SessionDto[]>('/profile/sessions')
    const r = unwrap<readonly SessionDto[]>(res)
    return r.ok ? Ok(r.value.map(toSession)) : r
  },
  async revokeSession(sessionId) {
    const res = await http.delete(`/profile/sessions/${sessionId}`)
    return unwrap<void>(res)
  },
  async revokeAllSessions() {
    const res = await http.delete('/profile/sessions')
    return unwrap<void>(res)
  },
  async getLoginHistory(filters) {
    const res = await http.get<PageResultDto<LoginEntryDto>>('/profile/login-history', {
      params: {
        from: filters.from?.toISOString(),
        to: filters.to?.toISOString(),
        page: filters.page,
        pageSize: filters.pageSize,
      },
    })
    const r = unwrap<PageResultDto<LoginEntryDto>>(res)
    return r.ok ? Ok(toPageResult(r.value, toEntry)) : r
  },
}
