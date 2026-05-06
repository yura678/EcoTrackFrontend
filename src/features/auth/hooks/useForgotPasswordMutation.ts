import { useMutation } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { AppErrorException } from '@domain/shared/app-error'

export const useForgotPasswordMutation = () => {
  const invoke = useUseCase((c) => c.authRepository.forgotPassword)
  return useMutation({
    mutationFn: async (email: string) => {
      const res = await invoke(email)
      if (!res.ok) throw new AppErrorException(res.error)
      return res.value
    },
  })
}
