import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

export const useRestoreEmissionSource = () => {
  const qc = useQueryClient()
  const restore = useUseCase((c) => c.emissionSourceRepository.restore)
  return useMutation({
    mutationFn: async (id: Id<'EmissionSource'>) => R.getOrThrow(await restore(id)),
    onSuccess: (source) => {
      qc.setQueryData(['emission-sources', 'detail', source.id], source)
      void qc.invalidateQueries({ queryKey: ['emission-sources'] })
      void qc.invalidateQueries({ queryKey: ['installations', 'sources'] })
      toast.success('Source restored')
    },
  })
}
