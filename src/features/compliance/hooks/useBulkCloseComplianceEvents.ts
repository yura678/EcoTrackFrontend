import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { BulkCloseComplianceEventsInput } from '@application/compliance/ports/ComplianceRepository'
import { complianceKeys } from '@features/measurements/keys'

export const useBulkCloseComplianceEvents = () => {
  const qc = useQueryClient()
  const bulkClose = useUseCase((c) => c.complianceRepository.bulkCloseEvents)
  return useMutation({
    mutationFn: async (input: BulkCloseComplianceEventsInput) => R.getOrThrow(await bulkClose(input)),
    onSuccess: (result) => {
      // One invalidation for the whole batch (the per-event SignalR broadcasts also arrive, but
      // the actor's own echoes are suppressed — see useComplianceLiveUpdates).
      void qc.invalidateQueries({ queryKey: complianceKeys.eventsList })
      const closed = result.closed.length
      const failed = result.failed.length
      toast.success(
        failed > 0 ? `Closed ${closed} event(s), ${failed} skipped` : `Closed ${closed} event(s)`,
      )
    },
  })
}
