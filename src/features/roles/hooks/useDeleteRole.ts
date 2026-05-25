import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import { Id } from '@domain/shared/id'
import { Result as R } from '@domain/shared/result'

export const useDeleteRole = () => {
  const qc = useQueryClient()
  const remove = useUseCase((c) => c.rolesRepository.delete)
  return useMutation({
    mutationFn: async (roleId: string) => R.getOrThrow(await remove(Id<'Role'>(roleId))),
    onSuccess: () => {
      toast.success('Role deleted')
      void qc.invalidateQueries({ queryKey: ['roles', 'list'] })
    },
  })
}
