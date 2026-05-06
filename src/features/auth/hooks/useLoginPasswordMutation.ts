import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useUseCase, container } from '@app/di/container'
import { loginPasswordCommand } from '@application/auth/commands/login-password.command'
import type { PasswordLoginInput } from '@application/auth/ports/AuthRepository'
import { useSessionStore } from '@stores/session.store'
import { AppErrorException } from '@domain/shared/app-error'

export const useLoginPasswordMutation = (redirectTo: string = '/dashboard') => {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const login = useUseCase((c) => loginPasswordCommand(c.authRepository))
  return useMutation({
    mutationFn: async (input: PasswordLoginInput) => {
      const res = await login(input)
      if (!res.ok) throw new AppErrorException(res.error)
      return res.value
    },
    onSuccess: (session) => {
      container.tokenStorage.setAccessToken(session.token.token, session.token.expiresAt)
      container.tokenStorage.setRefreshToken(session.token.refreshToken)
      useSessionStore.getState().setSession(session.token, session.profile)
      qc.invalidateQueries()
      // SuperAdmin has no enterprise context, so deep-link / dashboard targets would hit
      // ForbiddenState — route them to their actual home page instead.
      const target = session.profile.isSuperAdmin ? '/admin/enterprises' : redirectTo
      navigate(target, { replace: true })
    },
  })
}
