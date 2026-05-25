import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

export const useForcePasswordReset = () => {
  const reset = useUseCase((c) => c.usersRepository.forcePasswordReset)
  return useMutation({
    mutationFn: async (userId: Id<'User'>) => R.getOrThrow(await reset(userId)),
    onSuccess: () => toast.success('Password reset link sent'),
  })
}
