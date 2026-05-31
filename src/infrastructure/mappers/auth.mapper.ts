import { Id } from '@domain/shared/id'
import type { AccessToken, AuthSession, MembershipInfo, MyProfileInfo } from '@domain/auth'
import type {
  AccessTokenDto,
  AuthSessionDto,
  MembershipInfoDto,
  MyProfileInfoDto,
} from '@infrastructure/dtos/auth.dto'

export const toAccessToken = (dto: AccessTokenDto): AccessToken => ({
  token: dto.access_token,
  expiresAt: new Date(Date.now() + (dto.expires_in ?? 0) * 1000),
})

export const toMembershipInfo = (dto: MembershipInfoDto): MembershipInfo => ({
  enterpriseId: Id<'Enterprise'>(dto.enterpriseId),
  enterpriseName: dto.enterpriseName,
  roleId: Id<'Role'>(dto.roleId),
  roleName: dto.roleName,
  roleDisplayName: dto.roleDisplayName,
  joinedAt: new Date(dto.joinedAt),
})

export const toMyProfileInfo = (dto: MyProfileInfoDto): MyProfileInfo => ({
  userId: Id<'User'>(dto.userId),
  email: dto.email,
  emailConfirmed: dto.emailConfirmed,
  name: dto.name,
  familyName: dto.familyName,
  activeEnterpriseId: dto.activeEnterpriseId ? Id<'Enterprise'>(dto.activeEnterpriseId) : null,
  isSuperAdmin: dto.isSuperAdmin,
  roles: dto.roles,
  permissions: dto.permissions,
  memberships: dto.memberships.map(toMembershipInfo),
})

export const toAuthSession = (dto: AuthSessionDto): AuthSession => ({
  token: toAccessToken(dto.token),
  profile: toMyProfileInfo(dto.profile),
})
