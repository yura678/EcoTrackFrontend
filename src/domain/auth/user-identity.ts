import type { Id } from '@domain/shared'

export type LoginMethod = 'Password' | 'EmailCode'

export type LoginOutcome =
  | 'Success'
  | 'InvalidCredentials'
  | 'UserLocked'
  | 'EmailNotConfirmed'
  | 'UnknownEmail'
  | 'EnterpriseNotApproved'

// One active refresh-token row for the self-service sessions view. The server doesn't track
// userAgent/ipAddress on a session and doesn't tag "current" — the SPA can derive that by
// comparing id with the live refresh token in tokenStorage.
export interface SessionInfo {
  readonly id: Id<'Session'>
  readonly enterpriseId: Id<'Enterprise'> | null
  readonly enterpriseName: string | null
  readonly createdAt: Date
  readonly expiresAt: Date
}

export interface LoginHistoryEntry {
  readonly id: Id<'LoginEntry'>
  readonly occurredAt: Date
  readonly method: LoginMethod
  readonly outcome: LoginOutcome
  readonly ipAddress: string | null
  readonly userAgent: string | null
}
