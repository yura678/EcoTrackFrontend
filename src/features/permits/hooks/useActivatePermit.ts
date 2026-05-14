import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

export const useActivatePermit = () => {
  const qc = useQueryClient()
  const activate = useUseCase((c) => c.permitRepository.activate)
  return useMutation({
    mutationFn: async (id: Id<'Permit'>) => R.getOrThrow(await activate(id)),
    onSuccess: (permit) => {
      qc.setQueryData(['permits', 'detail', permit.id], permit)
      void qc.invalidateQueries({ queryKey: ['permits'] })
      void qc.invalidateQueries({ queryKey: ['installations', 'permits'] })
      toast.success('Permit activated')
    },
  })
}
