import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'
import type { ResolutionReason } from '@domain/compliance'
import { complianceKeys } from '@features/measurements/keys'

interface Vars {
  readonly id: Id<'ComplianceEvent'>
  readonly reason: ResolutionReason
  readonly note?: string
}

export const useCloseComplianceEvent = () => {
  const qc = useQueryClient()
  const close = useUseCase((c) => c.complianceRepository.closeEvent)
  return useMutation({
    mutationFn: async (vars: Vars) =>
      R.getOrThrow(await close({ id: vars.id, reason: vars.reason, note: vars.note })),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: complianceKeys.eventsList })
      toast.success('Event closed')
    },
  })
}
