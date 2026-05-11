import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { WaterEmissionSourceInput } from '@application/emission-source/ports/EmissionSourceRepository'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Args {
  readonly installationId: Id<'Installation'>
  readonly input: WaterEmissionSourceInput
}

export const useCreateWaterEmissionSource = () => {
  const qc = useQueryClient()
  const create = useUseCase((c) => c.emissionSourceRepository.createWater)
  return useMutation({
    mutationFn: async ({ installationId, input }: Args) =>
      R.getOrThrow(await create(installationId, input)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['emission-sources'] })
      void qc.invalidateQueries({ queryKey: ['installations', 'sources'] })
      toast.success('Water emission source created')
    },
  })
}
