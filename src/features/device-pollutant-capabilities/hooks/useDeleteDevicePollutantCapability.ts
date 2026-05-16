import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Args {
  readonly id: Id<'DevicePollutantCapability'>
  readonly deviceId: Id<'MonitoringDevice'>
}

export const useDeleteDevicePollutantCapability = () => {
  const qc = useQueryClient()
  const remove = useUseCase((c) => c.devicePollutantCapabilityRepository.delete)
  return useMutation({
    mutationFn: async ({ id }: Args) => R.getOrThrow(await remove(id)),
    onSuccess: (_capability, { deviceId }) => {
      void qc.invalidateQueries({ queryKey: ['devices', deviceId, 'capabilities'] })
      toast.success('Capability removed')
    },
  })
}
