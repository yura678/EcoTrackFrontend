import type {
  AuthRepository,
  PasswordLoginInput,
  RegisterByInvitationInput,
  RegisterEnterpriseInput,
  RequestCodeInput,
  ResetPasswordInput,
  VerifyCodeInput,
} from '@application/auth/ports/AuthRepository'
import type { Id } from '@domain/shared'
import { Ok } from '@domain/shared/result'
import { http } from '@infrastructure/http/axios-client'
import { setCsrfToken } from '@infrastructure/http/xsrf'
import { unwrap } from '@infrastructure/http/unwrap-result'
import { toAuthSession, toMembershipInfo } from '@infrastructure/mappers/auth.mapper'
import type { AuthSessionDto, CsrfTokenDto, MembershipInfoDto } from '@infrastructure/dtos/auth.dto'

export const authRepository: AuthRepository = {
  async loginPassword(input: PasswordLoginInput) {
    const res = await http.post<AuthSessionDto>('/auth/login/password', input)
    const r = unwrap<AuthSessionDto>(res)
    return r.ok ? Ok(toAuthSession(r.value)) : r
  },

  async requestLoginCode(input: RequestCodeInput) {
    const res = await http.post('/auth/login/request-code', input)
    return unwrap<void>(res)
  },

  async verifyLoginCode(input: VerifyCodeInput) {
    const res = await http.post<AuthSessionDto>('/auth/login/verify-code', input)
    const r = unwrap<AuthSessionDto>(res)
    return r.ok ? Ok(toAuthSession(r.value)) : r
  },

  async csrf() {
    // Seeds the antiforgery cookie pair (httpOnly secret + readable XSRF-TOKEN) AND returns the
    // request token in the body. We stash it in memory so it works cross-origin, where the readable
    // cookie isn't visible to the SPA's domain. Call before the first /auth/refresh on cold start.
    const res = await http.get<CsrfTokenDto>('/auth/csrf')
    const r = unwrap<CsrfTokenDto>(res)
    // Guard the token read: if the body lacks it we keep the existing (cookie) token rather than
    // throwing and breaking bootstrap — getCsrfToken() falls back to the readable cookie.
    if (r.ok && r.value?.csrfToken) setCsrfToken(r.value.csrfToken)
    return r.ok ? Ok(undefined) : r
  },

  async refresh() {
    // No body — the refresh token is an httpOnly cookie; withCredentials + X-XSRF-TOKEN are
    // attached by the axios client interceptors.
    const res = await http.post<AuthSessionDto>('/auth/refresh')
    const r = unwrap<AuthSessionDto>(res)
    return r.ok ? Ok(toAuthSession(r.value)) : r
  },

  async logout() {
    const res = await http.post('/auth/logout')
    return unwrap<void>(res)
  },

  async registerEnterprise(input: RegisterEnterpriseInput) {
    // The frontend collects firstName / lastName / confirmPassword and no separate userName,
    // but the backend command record uses Name / FamilyName / RepeatPassword / UserName.
    // Remap here at the wire boundary so the form's vocabulary stays user-friendly.
    const res = await http.post('/auth/register-enterprise', {
      userName: input.email,
      name: input.firstName,
      familyName: input.lastName,
      email: input.email,
      password: input.password,
      repeatPassword: input.password,
      enterpriseName: input.enterpriseName,
      edrpou: input.edrpou,
      address: input.address,
      sectorId: input.sectorId,
    })
    return unwrap<void>(res)
  },

  async registerByInvitation(input: RegisterByInvitationInput) {
    const res = await http.post('/auth/register-by-invitation', {
      token: input.token,
      email: input.email,
      name: input.firstName,
      familyName: input.lastName,
      password: input.password,
    })
    return unwrap<void>(res)
  },

  async confirmEmail(token: string) {
    const res = await http.post('/auth/confirm-email', { token })
    return unwrap<void>(res)
  },

  async resendConfirmation(email: string) {
    const res = await http.post('/auth/resend-confirmation', { email })
    return unwrap<void>(res)
  },

  async forgotPassword(email: string) {
    const res = await http.post('/auth/forgot-password', { email })
    return unwrap<void>(res)
  },

  async resetPassword(input: ResetPasswordInput) {
    const res = await http.post('/auth/reset-password', input)
    return unwrap<void>(res)
  },

  async getMemberships() {
    const res = await http.get<readonly MembershipInfoDto[]>('/auth/memberships')
    const r = unwrap<readonly MembershipInfoDto[]>(res)
    return r.ok ? Ok(r.value.map(toMembershipInfo)) : r
  },

  async switchEnterprise(enterpriseId: Id<'Enterprise'>) {
    const res = await http.post<AuthSessionDto>(`/auth/switch-enterprise/${enterpriseId}`)
    const r = unwrap<AuthSessionDto>(res)
    return r.ok ? Ok(toAuthSession(r.value)) : r
  },
}
