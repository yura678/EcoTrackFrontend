import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { useSessionStore } from '@stores/session.store'

// Existing-user accept flow. On success: refresh the session profile so the new membership
// shows up in the EnterpriseSwitcher dropdown immediately (the active enterprise is NOT
// switched — the user picks when to switch from the topbar menu).
export const useAcceptInvitation = () => {
  const qc = useQueryClient()
  const accept = useUseCase((c) => c.usersRepository.acceptInvitation)
  const fetchProfile = useUseCase((c) => c.profileRepository.getMyProfile)
  return useMutation({
    mutationFn: async (token: string) => R.getOrThrow(await accept(token)),
    onSuccess: async () => {
      // Pull a fresh profile so memberships/roles reflect the new tenant tie. We don't fail
      // the success path if this refresh errors — the accept itself already succeeded.
      const profileResult = await fetchProfile()
      if (profileResult.ok) {
        useSessionStore.getState().updateProfileFields(profileResult.value)
      }
      // ProfilePage reads from ['profile','me'] and EnterpriseSwitcher from
      // ['auth','memberships'] — both are TanStack caches the session-store push above
      // does not touch. Invalidate so the new membership actually surfaces in the UI.
      void qc.invalidateQueries({ queryKey: ['users'] })
      void qc.invalidateQueries({ queryKey: ['profile', 'me'] })
      void qc.invalidateQueries({ queryKey: ['auth', 'memberships'] })
      toast.success('You joined the enterprise')
    },
  })
}
