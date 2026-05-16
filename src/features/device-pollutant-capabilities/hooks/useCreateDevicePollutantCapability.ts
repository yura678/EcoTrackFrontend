import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { CreateDevicePollutantCapabilityInput } from '@application/device-pollutant-capability/ports/DevicePollutantCapabilityRepository'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Args {
  readonly deviceId: Id<'MonitoringDevice'>
  readonly input: CreateDevicePollutantCapabilityInput
}

export const useCreateDevicePollutantCapability = () => {
  const qc = useQueryClient()
  const create = useUseCase((c) => c.devicePollutantCapabilityRepository.create)
  return useMutation({
    mutationFn: async ({ deviceId, input }: Args) =>
      R.getOrThrow(await create(deviceId, input)),
    onSuccess: (_capability, { deviceId }) => {
      void qc.invalidateQueries({ queryKey: ['devices', deviceId, 'capabilities'] })
      toast.success('Capability added')
    },
    // Backend rejects duplicate (deviceId, pollutantId) with CapabilityAlreadyExistsException —
    // surfacing the message verbatim helps the operator pick a different pollutant.
  })
}
