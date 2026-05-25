import { useMutation } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import type { RegisterByInvitationInput } from '@application/auth/ports/AuthRepository'
import { AppErrorException } from '@domain/shared/app-error'

export const useRegisterByInvitation = () => {
  const invoke = useUseCase((c) => c.authRepository.registerByInvitation)
  return useMutation({
    mutationFn: async (input: RegisterByInvitationInput) => {
      const res = await invoke(input)
      if (!res.ok) throw new AppErrorException(res.error)
      return res.value
    },
  })
}
