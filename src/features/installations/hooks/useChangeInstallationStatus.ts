import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import type { InstallationStatus } from '@domain/enterprise'
import { Result as R } from '@domain/shared/result'

interface Args {
  readonly id: Id<'Installation'>
  readonly status: InstallationStatus
}

export const useChangeInstallationStatus = () => {
  const qc = useQueryClient()
  const setStatus = useUseCase((c) => c.installationRepository.setStatus)
  return useMutation({
    mutationFn: async ({ id, status }: Args) => R.getOrThrow(await setStatus(id, status)),
    onSuccess: (inst) => {
      qc.setQueryData(['installations', 'detail', inst.id], inst)
      void qc.invalidateQueries({ queryKey: ['installations'] })
      toast.success('Status updated')
    },
  })
}
