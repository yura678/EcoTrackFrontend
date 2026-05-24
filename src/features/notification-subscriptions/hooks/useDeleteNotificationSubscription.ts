import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

export const useDeleteNotificationSubscription = () => {
  const qc = useQueryClient()
  const remove = useUseCase((c) => c.notificationSubscriptionRepository.delete)
  return useMutation({
    mutationFn: async (id: Id<'NotificationSubscription'>) => R.getOrThrow(await remove(id)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['notifications', 'mine'] })
      toast.success('Subscription deleted')
    },
  })
}
