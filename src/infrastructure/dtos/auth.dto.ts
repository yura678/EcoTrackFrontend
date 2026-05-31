export interface AccessTokenDto {
  readonly access_token: string
  readonly token_type: string
  readonly expires_in: number
  // refresh_token is intentionally omitted — the backend delivers it via an httpOnly cookie.
}

export interface MembershipInfoDto {
  readonly enterpriseId: string
  readonly enterpriseName: string
  readonly roleId: string
  readonly roleName: string
  readonly roleDisplayName: string | null
  readonly joinedAt: string
}

export interface MyProfileInfoDto {
  readonly userId: string
  readonly email: string
  readonly emailConfirmed: boolean
  readonly name: string | null
  readonly familyName: string | null
  readonly activeEnterpriseId: string | null
  readonly isSuperAdmin: boolean
  readonly roles: readonly string[]
  readonly permissions: readonly string[]
  readonly memberships: readonly MembershipInfoDto[]
}

export interface AuthSessionDto {
  readonly token: AccessTokenDto
  readonly profile: MyProfileInfoDto
}

export interface CsrfTokenDto {
  readonly csrfToken: string
}

export interface UserCreateCommandResultDto {
  readonly userId: string
  readonly emailConfirmationRequired: boolean
}
