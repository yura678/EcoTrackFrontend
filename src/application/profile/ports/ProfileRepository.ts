import type { Id, PageResult, Result } from '@domain/shared'
import type { LoginHistoryEntry, MyProfileInfo, SessionInfo } from '@domain/auth'

export interface UpdateProfileInput {
  readonly name?: string
  readonly familyName?: string
}

export interface ChangePasswordInput {
  readonly currentPassword: string
  readonly newPassword: string
}

export interface LoginHistoryFilters {
  readonly from?: Date
  readonly to?: Date
  readonly page: number
  readonly pageSize: number
}

export interface ProfileRepository {
  getMyProfile(): Promise<Result<MyProfileInfo>>
  updateMyProfile(input: UpdateProfileInput): Promise<Result<MyProfileInfo>>
  changePassword(input: ChangePasswordInput): Promise<Result<void>>
  getMySessions(): Promise<Result<readonly SessionInfo[]>>
  revokeSession(sessionId: Id<'Session'>): Promise<Result<void>>
  revokeAllSessions(): Promise<Result<void>>
  getLoginHistory(filters: LoginHistoryFilters): Promise<Result<PageResult<LoginHistoryEntry>>>
}
