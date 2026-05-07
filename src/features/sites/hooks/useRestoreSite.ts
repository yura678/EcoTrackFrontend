import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

export const useRestoreSite = () => {
  const qc = useQueryClient()
  const restore = useUseCase((c) => c.siteRepository.restore)
  return useMutation({
    mutationFn: async (id: Id<'Site'>) => R.getOrThrow(await restore(id)),
    onSuccess: (site) => {
      qc.setQueryData(['sites', 'detail', site.id], site)
      void qc.invalidateQueries({ queryKey: ['sites'] })
      toast.success('Site restored')
    },
  })
}
