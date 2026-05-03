import type { UsersRepository } from '@application/users/ports/UsersRepository'
import { Ok } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { LoginHistoryEntry, LoginMethod, LoginOutcome } from '@domain/auth'
import type {
  AcceptInvitationResult,
  InvitationPreview,
  UserDetail,
  UserSummary,
} from '@domain/admin'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'
import { toPageResult } from '@infrastructure/mappers/page-result.mapper'
import type { PageResultDto } from '@infrastructure/dtos/common.dto'

interface UserSummaryDto {
  readonly id: string
  readonly email: string
  readonly userName: string
  readonly name: string | null
  readonly familyName: string | null
  readonly roleId: string | null
  readonly role: string | null
  readonly isActive: boolean
  readonly isLocked: boolean
  readonly emailConfirmed: boolean
  readonly lastLoginAt: string | null
  readonly enterpriseId: string | null
  readonly enterpriseName: string | null
}

interface MembershipInfoDto {
  readonly enterpriseId: string
  readonly enterpriseName: string
  readonly roleId: string
  readonly roleName: string
  readonly roleDisplayName: string | null
  readonly joinedAt: string
}

interface UserDetailDto {
  readonly userId: string
  readonly email: string
  readonly emailConfirmed: boolean
  readonly name: string | null
  readonly familyName: string | null
  readonly lockoutEnd: string | null
  readonly isLockedOut: boolean
  readonly accessFailedCount: number
  readonly membership: MembershipInfoDto | null
}

interface LoginEntryDto {
  readonly id: string
  readonly occurredAt: string
  readonly method: LoginMethod
  readonly outcome: LoginOutcome
  readonly ipAddress: string | null
  readonly userAgent: string | null
}

interface InvitationPreviewDto {
  readonly email: string
  readonly enterpriseName: string
  readonly roleName: string
  readonly roleDisplayName: string | null
  readonly expiresAt: string
}

interface AcceptInvitationResultDto {
  readonly enterpriseId: string
  readonly membershipId: string
}

const toSummary = (dto: UserSummaryDto): UserSummary => ({
  id: Id<'User'>(dto.id),
  email: dto.email,
  userName: dto.userName,
  name: dto.name,
  familyName: dto.familyName,
  roleId: dto.roleId ? Id<'Role'>(dto.roleId) : null,
  role: dto.role,
  isActive: dto.isActive,
  isLocked: dto.isLocked,
  emailConfirmed: dto.emailConfirmed,
  lastLoginAt: dto.lastLoginAt ? new Date(dto.lastLoginAt) : null,
  enterpriseId: dto.enterpriseId ? Id<'Enterprise'>(dto.enterpriseId) : null,
  enterpriseName: dto.enterpriseName,
})

const toDetail = (dto: UserDetailDto): UserDetail => ({
  userId: Id<'User'>(dto.userId),
  email: dto.email,
  emailConfirmed: dto.emailConfirmed,
  name: dto.name,
  familyName: dto.familyName,
  lockoutEnd: dto.lockoutEnd ? new Date(dto.lockoutEnd) : null,
  isLockedOut: dto.isLockedOut,
  accessFailedCount: dto.accessFailedCount,
  membership: dto.membership
    ? {
        enterpriseId: Id<'Enterprise'>(dto.membership.enterpriseId),
        enterpriseName: dto.membership.enterpriseName,
        roleId: Id<'Role'>(dto.membership.roleId),
        roleName: dto.membership.roleName,
        roleDisplayName: dto.membership.roleDisplayName,
        joinedAt: new Date(dto.membership.joinedAt),
      }
    : null,
})

const toEntry = (dto: LoginEntryDto): LoginHistoryEntry => ({
  id: Id<'LoginEntry'>(dto.id),
  occurredAt: new Date(dto.occurredAt),
  method: dto.method,
  outcome: dto.outcome,
  ipAddress: dto.ipAddress,
  userAgent: dto.userAgent,
})

export const usersRepository: UsersRepository = {
  async listEnterpriseUsers() {
    const res = await http.get<readonly UserSummaryDto[]>('/users')
    const r = unwrap<readonly UserSummaryDto[]>(res)
    return r.ok ? Ok(r.value.map(toSummary)) : r
  },
  async listAllUsers() {
    const res = await http.get<readonly UserSummaryDto[]>('/users/all')
    const r = unwrap<readonly UserSummaryDto[]>(res)
    return r.ok ? Ok(r.value.map(toSummary)) : r
  },
  async invite(input) {
    // Backend: SendInvitationCommand { Email, RoleId } — body must use camelCase roleId, not role.
    const res = await http.post<string>('/users/invite', {
      email: input.email,
      roleId: input.roleId,
    })
    return unwrap<string>(res)
  },
  async setRole(input) {
    // Backend: PUT /users/{id}/role { RoleId, EnterpriseId? } — SuperAdmin must pass
    // enterpriseId so the handler knows which membership to touch; admin omits it and the
    // backend takes the enterprise from the JWT's CompanyId claim.
    const res = await http.put(`/users/${input.userId}/role`, {
      roleId: input.roleId,
      enterpriseId: input.enterpriseId,
    })
    return unwrap<void>(res)
  },
  async removeMembership(userId, enterpriseId) {
    // SuperAdmin passes enterpriseId via query string; admin omits it.
    const res = await http.delete(`/users/${userId}/membership`, {
      params: enterpriseId ? { enterpriseId } : undefined,
    })
    return unwrap<void>(res)
  },
  async restoreMembership(userId, enterpriseId) {
    // Re-activates the membership using its previously-stored RoleId. SuperAdmin passes
    // enterpriseId via query string; admin omits it (backend takes it from JWT).
    const res = await http.post(`/users/${userId}/membership/restore`, null, {
      params: enterpriseId ? { enterpriseId } : undefined,
    })
    return unwrap<void>(res)
  },
  async forcePasswordReset(userId) {
    const res = await http.post(`/users/${userId}/force-password-reset`)
    return unwrap<void>(res)
  },
  async getById(userId) {
    const res = await http.get<UserDetailDto>(`/users/${userId}`)
    const r = unwrap<UserDetailDto>(res)
    return r.ok ? Ok(toDetail(r.value)) : r
  },
  async unlock(userId) {
    const res = await http.post(`/users/${userId}/unlock`)
    return unwrap<void>(res)
  },
  async revokeSessions(userId, enterpriseId) {
    // SuperAdmin passes enterpriseId via query string; admin omits it.
    const res = await http.delete(`/users/${userId}/sessions`, {
      params: enterpriseId ? { enterpriseId } : undefined,
    })
    return unwrap<void>(res)
  },
  async updateEmail(userId, email) {
    // Backend: ChangeUserEmailBody { NewEmail } — body shape `{ newEmail }`.
    const res = await http.put(`/users/${userId}/email`, { newEmail: email })
    return unwrap<void>(res)
  },
  async getLoginHistory(userId, page, pageSize) {
    const res = await http.get<PageResultDto<LoginEntryDto>>(`/users/${userId}/login-history`, {
      params: { page, pageSize },
    })
    const r = unwrap<PageResultDto<LoginEntryDto>>(res)
    return r.ok ? Ok(toPageResult(r.value, toEntry)) : r
  },
  async getInvitationPreview(token) {
    const res = await http.get<InvitationPreviewDto>(
      `/users/invitations/${encodeURIComponent(token)}`,
    )
    const r = unwrap<InvitationPreviewDto>(res)
    return r.ok
      ? Ok<InvitationPreview>({
          email: r.value.email,
          enterpriseName: r.value.enterpriseName,
          roleName: r.value.roleName,
          roleDisplayName: r.value.roleDisplayName,
          expiresAt: new Date(r.value.expiresAt),
        })
      : r
  },
  async acceptInvitation(token) {
    const res = await http.post<AcceptInvitationResultDto>(
      `/users/invitations/${encodeURIComponent(token)}/accept`,
    )
    const r = unwrap<AcceptInvitationResultDto>(res)
    return r.ok
      ? Ok<AcceptInvitationResult>({
          enterpriseId: Id<'Enterprise'>(r.value.enterpriseId),
          membershipId: Id<'UserEnterpriseMembership'>(r.value.membershipId),
        })
      : r
  },
}
