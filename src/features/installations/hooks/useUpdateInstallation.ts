import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { InstallationUpdateInput } from '@application/installation/ports/InstallationRepository'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Args {
  readonly id: Id<'Installation'>
  readonly input: InstallationUpdateInput
}

export const useUpdateInstallation = () => {
  const qc = useQueryClient()
  const update = useUseCase((c) => c.installationRepository.update)
  return useMutation({
    mutationFn: async ({ id, input }: Args) => R.getOrThrow(await update(id, input)),
    onSuccess: (inst) => {
      qc.setQueryData(['installations', 'detail', inst.id], inst)
      void qc.invalidateQueries({ queryKey: ['installations'] })
      toast.success('Installation updated')
    },
  })
}
