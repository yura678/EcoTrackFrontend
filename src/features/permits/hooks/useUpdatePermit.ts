import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { PermitInput } from '@application/permit/ports/PermitRepository'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Args {
  readonly id: Id<'Permit'>
  readonly input: PermitInput
}

export const useUpdatePermit = () => {
  const qc = useQueryClient()
  const update = useUseCase((c) => c.permitRepository.update)
  return useMutation({
    mutationFn: async ({ id, input }: Args) => R.getOrThrow(await update(id, input)),
    onSuccess: (permit) => {
      qc.setQueryData(['permits', 'detail', permit.id], permit)
      void qc.invalidateQueries({ queryKey: ['permits'] })
      void qc.invalidateQueries({ queryKey: ['installations', 'permits'] })
      toast.success('Permit updated')
    },
  })
}
