import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { ChangePasswordInput } from '@application/profile/ports/ProfileRepository'
import { Result as R } from '@domain/shared/result'

export const useChangePassword = () => {
  const change = useUseCase((c) => c.profileRepository.changePassword)
  return useMutation({
    mutationFn: async (input: ChangePasswordInput) => R.getOrThrow(await change(input)),
    onSuccess: () => {
      toast.success('Password updated')
    },
  })
}
