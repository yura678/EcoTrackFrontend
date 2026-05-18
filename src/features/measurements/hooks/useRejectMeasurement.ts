import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import type { Id } from '@domain/shared'
import { measurementKeys } from '../keys'

interface RejectArgs {
  readonly id: Id<'Measurement'>
  readonly reason: string
}

export const useRejectMeasurement = () => {
  const qc = useQueryClient()
  const reject = useUseCase((c) => c.measurementRepository.reject)
  return useMutation({
    mutationFn: async ({ id, reason }: RejectArgs) =>
      R.getOrThrow(await reject(id, reason)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: measurementKeys.all })
      toast.success('Measurement rejected')
    },
  })
}
