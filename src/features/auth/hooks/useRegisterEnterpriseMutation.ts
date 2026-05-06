import { useMutation } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { registerEnterpriseCommand } from '@application/auth/commands/register-enterprise.command'
import type { RegisterEnterpriseInput } from '@application/auth/ports/AuthRepository'
import { AppErrorException } from '@domain/shared/app-error'

export const useRegisterEnterpriseMutation = () => {
  const invoke = useUseCase((c) => registerEnterpriseCommand(c.authRepository))
  return useMutation({
    mutationFn: async (input: RegisterEnterpriseInput) => {
      const res = await invoke(input)
      if (!res.ok) throw new AppErrorException(res.error)
      return res.value
    },
  })
}
