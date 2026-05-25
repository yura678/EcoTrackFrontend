import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

export const useUnlockUser = () => {
  const qc = useQueryClient()
  const unlock = useUseCase((c) => c.usersRepository.unlock)
  return useMutation({
    mutationFn: async (userId: Id<'User'>) => R.getOrThrow(await unlock(userId)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['users'] })
      toast.success('User unlocked')
    },
  })
}
