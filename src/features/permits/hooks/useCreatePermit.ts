import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { PermitInput } from '@application/permit/ports/PermitRepository'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Args {
  readonly installationId: Id<'Installation'>
  readonly input: PermitInput
}

export const useCreatePermit = () => {
  const qc = useQueryClient()
  const create = useUseCase((c) => c.permitRepository.create)
  return useMutation({
    mutationFn: async ({ installationId, input }: Args) =>
      R.getOrThrow(await create(installationId, input)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['permits'] })
      void qc.invalidateQueries({ queryKey: ['installations', 'permits'] })
      toast.success('Permit created')
    },
  })
}
