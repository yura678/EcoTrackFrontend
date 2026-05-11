import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { AirEmissionSourceInput } from '@application/emission-source/ports/EmissionSourceRepository'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Args {
  readonly id: Id<'EmissionSource'>
  readonly input: AirEmissionSourceInput
}

export const useUpdateAirEmissionSource = () => {
  const qc = useQueryClient()
  const update = useUseCase((c) => c.emissionSourceRepository.updateAir)
  return useMutation({
    mutationFn: async ({ id, input }: Args) => R.getOrThrow(await update(id, input)),
    onSuccess: (source) => {
      qc.setQueryData(['emission-sources', 'detail', source.id], source)
      void qc.invalidateQueries({ queryKey: ['emission-sources'] })
      void qc.invalidateQueries({ queryKey: ['installations', 'sources'] })
      toast.success('Source updated')
    },
  })
}
