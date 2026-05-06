import { useMutation } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { requestLoginCodeCommand } from '@application/auth/commands/login-request-code.command'
import type { RequestCodeInput } from '@application/auth/ports/AuthRepository'
import { Result as R } from '@domain/shared/result'

export const useRequestCodeMutation = () => {
  const invoke = useUseCase((c) => requestLoginCodeCommand(c.authRepository))
  return useMutation({
    mutationFn: async (input: RequestCodeInput) => R.getOrThrow(await invoke(input)),
  })
}
