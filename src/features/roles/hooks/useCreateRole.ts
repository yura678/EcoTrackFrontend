import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'

export const useCreateRole = () => {
  const qc = useQueryClient()
  const create = useUseCase((c) => c.rolesRepository.create)
  return useMutation({
    mutationFn: async (name: string) => R.getOrThrow(await create({ name })),
    onSuccess: () => {
      toast.success('Role created')
      void qc.invalidateQueries({ queryKey: ['roles', 'list'] })
    },
  })
}
