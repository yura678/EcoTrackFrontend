import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

export const useDeleteMonitoringDevice = () => {
  const qc = useQueryClient()
  const remove = useUseCase((c) => c.monitoringDeviceRepository.delete)
  return useMutation({
    mutationFn: async (id: Id<'MonitoringDevice'>) => R.getOrThrow(await remove(id)),
    onSuccess: (device) => {
      qc.setQueryData(['devices', 'detail', device.id], device)
      void qc.invalidateQueries({ queryKey: ['devices'] })
      void qc.invalidateQueries({ queryKey: ['installations', 'devices'] })
      toast.success('Device deleted')
    },
    // Backend refuses deletion when raw_measurement rows reference the device; the message
    // is surfaced verbatim so the operator knows what's blocking removal.
  })
}
