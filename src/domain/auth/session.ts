import type { Id } from '@domain/shared'

export interface AccessToken {
  readonly token: string
  readonly expiresAt: Date
  // The refresh token is no longer surfaced to the client — it lives only in an httpOnly cookie.
}

export interface MembershipInfo {
  readonly enterpriseId: Id<'Enterprise'>
  readonly enterpriseName: string
  readonly roleId: Id<'Role'>
  readonly roleName: string
  readonly roleDisplayName: string | null
  readonly joinedAt: Date
}

// Mirrors backend Application.Models.Profile.MyProfileInfo. Roles/permissions reflect the
// caller's effective access for the active enterprise — SuperAdmin shows up in roles with
// empty permissions (bypass is server-side).
export interface MyProfileInfo {
  readonly userId: Id<'User'>
  readonly email: string
  readonly emailConfirmed: boolean
  readonly name: string | null
  readonly familyName: string | null
  readonly activeEnterpriseId: Id<'Enterprise'> | null
  readonly isSuperAdmin: boolean
  readonly roles: readonly string[]
  readonly permissions: readonly string[]
  readonly memberships: readonly MembershipInfo[]
}

// Bundle returned by token-issuing endpoints (login/refresh/switch-enterprise). Lets the SPA
// hydrate the session in one roundtrip — no follow-up /profile/me call required.
export interface AuthSession {
  readonly token: AccessToken
  readonly profile: MyProfileInfo
}
