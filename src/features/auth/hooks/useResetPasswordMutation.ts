import { useMutation } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import type { ResetPasswordInput } from '@application/auth/ports/AuthRepository'
import { AppErrorException } from '@domain/shared/app-error'

export const useResetPasswordMutation = () => {
  const invoke = useUseCase((c) => c.authRepository.resetPassword)
  return useMutation({
    mutationFn: async (input: ResetPasswordInput) => {
      const res = await invoke(input)
      if (!res.ok) throw new AppErrorException(res.error)
      return res.value
    },
  })
}
