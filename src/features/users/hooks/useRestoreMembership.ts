import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Vars {
  readonly userId: Id<'User'>
  // SuperAdmin acts cross-tenant — UsersPage passes the row's enterpriseId; admin omits it
  // (backend falls back to the JWT's CompanyId).
  readonly enterpriseId?: Id<'Enterprise'>
}

export const useRestoreMembership = () => {
  const qc = useQueryClient()
  const restore = useUseCase((c) => c.usersRepository.restoreMembership)
  return useMutation({
    mutationFn: async (vars: Vars) =>
      R.getOrThrow(await restore(vars.userId, vars.enterpriseId)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['users'] })
      toast.success('User restored to enterprise')
    },
  })
}
