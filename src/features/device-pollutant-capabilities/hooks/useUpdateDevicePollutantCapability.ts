import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { UpdateDevicePollutantCapabilityInput } from '@application/device-pollutant-capability/ports/DevicePollutantCapabilityRepository'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Args {
  readonly id: Id<'DevicePollutantCapability'>
  readonly deviceId: Id<'MonitoringDevice'>
  readonly input: UpdateDevicePollutantCapabilityInput
}

export const useUpdateDevicePollutantCapability = () => {
  const qc = useQueryClient()
  const update = useUseCase((c) => c.devicePollutantCapabilityRepository.update)
  return useMutation({
    mutationFn: async ({ id, input }: Args) => R.getOrThrow(await update(id, input)),
    onSuccess: (_capability, { deviceId }) => {
      void qc.invalidateQueries({ queryKey: ['devices', deviceId, 'capabilities'] })
      toast.success('Capability updated')
    },
  })
}
