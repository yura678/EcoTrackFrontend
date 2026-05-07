import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

export const useApproveEnterprise = () => {
  const qc = useQueryClient()
  const approve = useUseCase((c) => c.enterpriseRepository.approve)
  return useMutation({
    mutationFn: async (id: Id<'Enterprise'>) => R.getOrThrow(await approve(id)),
    onSuccess: () => {
      // Invalidate both "all" and "pending" tabs so the just-approved row reflects its new
      // Active status (and disappears from the pending queue).
      void qc.invalidateQueries({ queryKey: ['enterprises'] })
      toast.success('Enterprise approved')
    },
  })
}
