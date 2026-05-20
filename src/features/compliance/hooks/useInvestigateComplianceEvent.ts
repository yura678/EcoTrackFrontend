import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'
import { complianceKeys } from '@features/measurements/keys'

export const useInvestigateComplianceEvent = () => {
  const qc = useQueryClient()
  const setInvestigating = useUseCase((c) => c.complianceRepository.setInvestigating)
  return useMutation({
    mutationFn: async (id: Id<'ComplianceEvent'>) => R.getOrThrow(await setInvestigating(id)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: complianceKeys.eventsList })
      toast.success('Event marked as Investigating')
    },
  })
}
