import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

export const useRevokeSession = () => {
  const qc = useQueryClient()
  const revoke = useUseCase((c) => c.profileRepository.revokeSession)
  return useMutation({
    mutationFn: async (sessionId: Id<'Session'>) => R.getOrThrow(await revoke(sessionId)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['profile', 'sessions'] })
      toast.success('Session revoked')
    },
  })
}
