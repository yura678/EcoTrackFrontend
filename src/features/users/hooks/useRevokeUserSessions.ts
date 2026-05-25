import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Vars {
  readonly userId: Id<'User'>
  readonly enterpriseId?: Id<'Enterprise'>
}

export const useRevokeUserSessions = () => {
  const revoke = useUseCase((c) => c.usersRepository.revokeSessions)
  return useMutation({
    mutationFn: async (vars: Vars) =>
      R.getOrThrow(await revoke(vars.userId, vars.enterpriseId)),
    onSuccess: () => toast.success('User sessions revoked'),
  })
}
