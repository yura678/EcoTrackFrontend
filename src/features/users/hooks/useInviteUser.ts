import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { InviteUserInput } from '@application/users/ports/UsersRepository'
import { AppErrorException } from '@domain/shared/app-error'
import { Result as R } from '@domain/shared/result'

// Returns invitation token string on success — caller decides how to surface it (toast,
// dialog, copy-to-clipboard, etc.). Backend automatically emails the invite link.
// Same endpoint handles both new and existing users; the only invite-specific error we
// need to translate is 409 Conflict — the recipient is already a member of this enterprise.
export const useInviteUser = () => {
  const qc = useQueryClient()
  const invite = useUseCase((c) => c.usersRepository.invite)
  return useMutation({
    // Opt out of the global MutationCache toast so the local onError can translate the 409
    // into a friendlier, invite-specific message without showing a second toast.
    meta: { silentErrors: true },
    mutationFn: async (input: InviteUserInput) => R.getOrThrow(await invite(input)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['users'] })
      toast.success('Invitation sent')
    },
    onError: (e) => {
      if (e instanceof AppErrorException && e.error.kind === 'Conflict') {
        toast.error('User is already a member of this enterprise')
        return
      }
      toast.error(e instanceof Error ? e.message : 'Failed to send invitation')
    },
  })
}
