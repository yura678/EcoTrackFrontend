import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Args {
  readonly roleId: Id<'Role'>
  readonly permissions: readonly string[]
}

export const useUpdateRolePermissions = () => {
  const qc = useQueryClient()
  const update = useUseCase((c) => c.rolesRepository.updatePermissions)
  return useMutation({
    mutationFn: async ({ roleId, permissions }: Args) =>
      R.getOrThrow(await update({ roleId, permissions })),
    onSuccess: (_void, { roleId }) => {
      void qc.invalidateQueries({ queryKey: ['roles', 'permissions', roleId] })
      void qc.invalidateQueries({ queryKey: ['roles'] })
      toast.success('Permissions updated')
    },
  })
}
