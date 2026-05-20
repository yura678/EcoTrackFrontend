import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'
import { complianceKeys } from '@features/measurements/keys'

export const useReopenComplianceEvent = () => {
  const qc = useQueryClient()
  const reopen = useUseCase((c) => c.complianceRepository.reopenEvent)
  return useMutation({
    mutationFn: async (id: Id<'ComplianceEvent'>) => R.getOrThrow(await reopen(id)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: complianceKeys.eventsList })
      toast.success('Event reopened')
    },
  })
}
