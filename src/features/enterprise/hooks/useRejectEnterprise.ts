import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Vars {
  readonly id: Id<'Enterprise'>
  readonly reason: string
}

export const useRejectEnterprise = () => {
  const qc = useQueryClient()
  const reject = useUseCase((c) => c.enterpriseRepository.reject)
  return useMutation({
    mutationFn: async (vars: Vars) =>
      R.getOrThrow(await reject(vars.id, vars.reason)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['enterprises'] })
      toast.success('Enterprise rejected')
    },
  })
}
