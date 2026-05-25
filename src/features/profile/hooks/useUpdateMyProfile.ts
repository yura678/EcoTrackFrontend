import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { UpdateProfileInput } from '@application/profile/ports/ProfileRepository'
import { Result as R } from '@domain/shared/result'
import { useSessionStore } from '@stores/session.store'

export const useUpdateMyProfile = () => {
  const qc = useQueryClient()
  const update = useUseCase((c) => c.profileRepository.updateMyProfile)
  return useMutation({
    mutationFn: async (input: UpdateProfileInput) => R.getOrThrow(await update(input)),
    onSuccess: (profile) => {
      qc.setQueryData(['profile', 'me'], profile)
      useSessionStore.getState().updateProfileFields(profile)
      toast.success('Profile updated')
    },
  })
}
