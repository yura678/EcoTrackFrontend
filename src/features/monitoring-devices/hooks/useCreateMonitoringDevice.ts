import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { CreateMonitoringDeviceInput } from '@application/monitoring-device/ports/MonitoringDeviceRepository'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Args {
  readonly installationId: Id<'Installation'>
  readonly input: CreateMonitoringDeviceInput
}

export const useCreateMonitoringDevice = () => {
  const qc = useQueryClient()
  const create = useUseCase((c) => c.monitoringDeviceRepository.create)
  return useMutation({
    mutationFn: async ({ installationId, input }: Args) =>
      R.getOrThrow(await create(installationId, input)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['devices'] })
      void qc.invalidateQueries({ queryKey: ['installations', 'devices'] })
      toast.success('Device created')
    },
  })
}
