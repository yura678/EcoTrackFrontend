import type { Id } from '@domain/shared'

export interface UserSummary {
  readonly id: Id<'User'>
  readonly email: string
  readonly userName: string
  readonly name: string | null
  readonly familyName: string | null
  readonly roleId: Id<'Role'> | null
  readonly role: string | null
  readonly isActive: boolean
  readonly isLocked: boolean
  readonly emailConfirmed: boolean
  readonly lastLoginAt: Date | null
  readonly enterpriseId: Id<'Enterprise'> | null
  readonly enterpriseName: string | null
}

export interface AcceptInvitationResult {
  readonly enterpriseId: Id<'Enterprise'>
  readonly membershipId: Id<'UserEnterpriseMembership'>
}

export interface UserDetail {
  readonly userId: Id<'User'>
  readonly email: string
  readonly emailConfirmed: boolean
  readonly name: string | null
  readonly familyName: string | null
  readonly lockoutEnd: Date | null
  readonly isLockedOut: boolean
  readonly accessFailedCount: number
  readonly membership: {
    readonly enterpriseId: Id<'Enterprise'>
    readonly enterpriseName: string
    readonly roleId: Id<'Role'>
    readonly roleName: string
    readonly roleDisplayName: string | null
    readonly joinedAt: Date
  } | null
}
