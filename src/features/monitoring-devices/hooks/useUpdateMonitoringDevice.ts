import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { UpdateMonitoringDeviceInput } from '@application/monitoring-device/ports/MonitoringDeviceRepository'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Args {
  readonly id: Id<'MonitoringDevice'>
  readonly input: UpdateMonitoringDeviceInput
}

export const useUpdateMonitoringDevice = () => {
  const qc = useQueryClient()
  const update = useUseCase((c) => c.monitoringDeviceRepository.update)
  return useMutation({
    mutationFn: async ({ id, input }: Args) => R.getOrThrow(await update(id, input)),
    onSuccess: (device) => {
      qc.setQueryData(['devices', 'detail', device.id], device)
      void qc.invalidateQueries({ queryKey: ['devices'] })
      void qc.invalidateQueries({ queryKey: ['installations', 'devices'] })
      toast.success('Device updated')
    },
  })
}
