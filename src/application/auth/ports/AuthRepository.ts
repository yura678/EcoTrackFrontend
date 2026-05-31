import type { Id, Result } from '@domain/shared'
import type { AuthSession, MembershipInfo } from '@domain/auth'

export interface PasswordLoginInput {
  readonly email: string
  readonly password: string
}

export interface RequestCodeInput {
  readonly email: string
}

export interface VerifyCodeInput {
  readonly email: string
  readonly code: string
}

export interface RegisterEnterpriseInput {
  readonly email: string
  readonly password: string
  readonly firstName: string
  readonly lastName: string
  readonly enterpriseName: string
  readonly edrpou: string
  readonly address: string
  readonly sectorId: Id<'Sector'>
}

export interface RegisterByInvitationInput {
  readonly token: string
  readonly email: string
  readonly firstName: string
  readonly lastName: string
  readonly password: string
}

export interface ResetPasswordInput {
  readonly email: string
  readonly token: string
  readonly newPassword: string
}

export interface AuthRepository {
  loginPassword(input: PasswordLoginInput): Promise<Result<AuthSession>>
  requestLoginCode(input: RequestCodeInput): Promise<Result<void>>
  verifyLoginCode(input: VerifyCodeInput): Promise<Result<AuthSession>>
  // Refresh token rides in an httpOnly cookie — no input. Seed the antiforgery token via csrf() first.
  refresh(): Promise<Result<AuthSession>>
  // Seeds the antiforgery cookie pair so the next cookie-authenticated /auth/refresh passes CSRF.
  csrf(): Promise<Result<void>>
  logout(): Promise<Result<void>>
  registerEnterprise(input: RegisterEnterpriseInput): Promise<Result<void>>
  registerByInvitation(input: RegisterByInvitationInput): Promise<Result<void>>
  confirmEmail(token: string): Promise<Result<void>>
  resendConfirmation(email: string): Promise<Result<void>>
  forgotPassword(email: string): Promise<Result<void>>
  resetPassword(input: ResetPasswordInput): Promise<Result<void>>
  getMemberships(): Promise<Result<readonly MembershipInfo[]>>
  switchEnterprise(enterpriseId: Id<'Enterprise'>): Promise<Result<AuthSession>>
}
