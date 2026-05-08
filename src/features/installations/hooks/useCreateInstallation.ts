import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { InstallationCreateInput } from '@application/installation/ports/InstallationRepository'
import { Result as R } from '@domain/shared/result'

export const useCreateInstallation = () => {
  const qc = useQueryClient()
  const create = useUseCase((c) => c.installationRepository.create)
  return useMutation({
    mutationFn: async (input: InstallationCreateInput) => R.getOrThrow(await create(input)),
    onSuccess: (inst) => {
      void qc.invalidateQueries({ queryKey: ['installations'] })
      void qc.invalidateQueries({ queryKey: ['installations', 'forSite', inst.siteId] })
      toast.success('Installation created')
    },
  })
}
