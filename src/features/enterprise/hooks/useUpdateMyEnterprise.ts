import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { UpdateEnterpriseInput } from '@application/enterprise/ports/EnterpriseRepository'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Args {
  readonly id: Id<'Enterprise'>
  readonly input: UpdateEnterpriseInput
}

export const useUpdateMyEnterprise = () => {
  const qc = useQueryClient()
  const update = useUseCase((c) => c.enterpriseRepository.update)
  return useMutation({
    mutationFn: async ({ id, input }: Args) => R.getOrThrow(await update(id, input)),
    onSuccess: (enterprise) => {
      qc.setQueryData(['enterprises', 'current'], enterprise)
      void qc.invalidateQueries({ queryKey: ['enterprises'] })
      toast.success('Enterprise updated')
    },
  })
}
