import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { SiteInput } from '@application/site/ports/SiteRepository'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface UpdateSiteArgs {
  readonly id: Id<'Site'>
  readonly input: SiteInput
}

export const useUpdateSite = () => {
  const qc = useQueryClient()
  const update = useUseCase((c) => c.siteRepository.update)
  return useMutation({
    mutationFn: async ({ id, input }: UpdateSiteArgs) => R.getOrThrow(await update(id, input)),
    onSuccess: (site) => {
      qc.setQueryData(['sites', 'detail', site.id], site)
      void qc.invalidateQueries({ queryKey: ['sites'] })
      toast.success('Site updated')
    },
  })
}
