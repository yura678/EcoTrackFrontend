import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { SiteInput } from '@application/site/ports/SiteRepository'
import { Result as R } from '@domain/shared/result'

export const useCreateSite = () => {
  const qc = useQueryClient()
  const create = useUseCase((c) => c.siteRepository.create)
  return useMutation({
    mutationFn: async (input: SiteInput) => R.getOrThrow(await create(input)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sites'] })
      toast.success('Site created')
    },
  })
}
