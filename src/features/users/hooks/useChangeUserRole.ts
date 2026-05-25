import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { SetRoleInput } from '@application/users/ports/UsersRepository'
import { Result as R } from '@domain/shared/result'

export const useChangeUserRole = () => {
  const qc = useQueryClient()
  const setRole = useUseCase((c) => c.usersRepository.setRole)
  return useMutation({
    mutationFn: async (input: SetRoleInput) => R.getOrThrow(await setRole(input)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['users'] })
      toast.success('Role updated')
    },
  })
}
