import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { CreateNotificationSubscriptionInput } from '@application/notification-subscription/ports/NotificationSubscriptionRepository'
import { Result as R } from '@domain/shared/result'

export const useCreateNotificationSubscription = () => {
  const qc = useQueryClient()
  const create = useUseCase((c) => c.notificationSubscriptionRepository.create)
  return useMutation({
    mutationFn: async (input: CreateNotificationSubscriptionInput) =>
      R.getOrThrow(await create(input)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['notifications', 'mine'] })
      toast.success('Subscription created')
    },
  })
}
