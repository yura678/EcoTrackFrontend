import type { Id, PageResult, Result } from '@domain/shared'
import type { LoginHistoryEntry } from '@domain/auth'
import type { AcceptInvitationResult, InvitationPreview, UserDetail, UserSummary } from '@domain/admin'

export interface InviteUserInput {
  readonly email: string
  readonly roleId: Id<'Role'>
}

export interface SetRoleInput {
  readonly userId: Id<'User'>
  readonly roleId: Id<'Role'>
  // SuperAdmin acts cross-tenant and must specify which enterprise's membership row to
  // touch (the user may belong to several). Tenant admins leave this undefined — the
  // backend then derives the enterprise from the JWT.
  readonly enterpriseId?: Id<'Enterprise'>
}

export interface UsersRepository {
  listEnterpriseUsers(): Promise<Result<readonly UserSummary[]>>
  listAllUsers(): Promise<Result<readonly UserSummary[]>>
  invite(input: InviteUserInput): Promise<Result<string>>
  setRole(input: SetRoleInput): Promise<Result<void>>
  removeMembership(userId: Id<'User'>, enterpriseId?: Id<'Enterprise'>): Promise<Result<void>>
  restoreMembership(userId: Id<'User'>, enterpriseId?: Id<'Enterprise'>): Promise<Result<void>>
  forcePasswordReset(userId: Id<'User'>): Promise<Result<void>>
  getById(userId: Id<'User'>): Promise<Result<UserDetail>>
  unlock(userId: Id<'User'>): Promise<Result<void>>
  revokeSessions(userId: Id<'User'>, enterpriseId?: Id<'Enterprise'>): Promise<Result<void>>
  updateEmail(userId: Id<'User'>, email: string): Promise<Result<void>>
  getLoginHistory(
    userId: Id<'User'>,
    page: number,
    pageSize: number,
  ): Promise<Result<PageResult<LoginHistoryEntry>>>
  getInvitationPreview(token: string): Promise<Result<InvitationPreview>>
  // Existing user accepts an invitation token they received by email. Caller must be
  // authenticated with an email that matches the invitation; backend creates the membership.
  acceptInvitation(token: string): Promise<Result<AcceptInvitationResult>>
}
