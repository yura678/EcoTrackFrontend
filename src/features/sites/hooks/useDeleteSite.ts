import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

export const useDeleteSite = () => {
  const qc = useQueryClient()
  const remove = useUseCase((c) => c.siteRepository.delete)
  return useMutation({
    mutationFn: async (id: Id<'Site'>) => R.getOrThrow(await remove(id)),
    onSuccess: (site) => {
      qc.setQueryData(['sites', 'detail', site.id], site)
      void qc.invalidateQueries({ queryKey: ['sites'] })
      toast.success('Site deleted')
    },
    // Server refuses deletion when there are operating installations — surface that message
    // verbatim so the user knows what to do next.
  })
}
