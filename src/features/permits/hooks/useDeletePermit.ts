import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

export const useDeletePermit = () => {
  const qc = useQueryClient()
  const remove = useUseCase((c) => c.permitRepository.delete)
  return useMutation({
    mutationFn: async (id: Id<'Permit'>) => R.getOrThrow(await remove(id)),
    onSuccess: (permit) => {
      qc.setQueryData(['permits', 'detail', permit.id], permit)
      void qc.invalidateQueries({ queryKey: ['permits'] })
      void qc.invalidateQueries({ queryKey: ['installations', 'permits'] })
      toast.success('Permit deleted')
    },
    // Backend rejects deletion of non-Draft permits — surface the message so the user
    // knows to archive/revoke instead.
  })
}
