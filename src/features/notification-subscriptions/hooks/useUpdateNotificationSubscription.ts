import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { UpdateNotificationSubscriptionInput } from '@application/notification-subscription/ports/NotificationSubscriptionRepository'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Args {
  readonly id: Id<'NotificationSubscription'>
  readonly input: UpdateNotificationSubscriptionInput
}

export const useUpdateNotificationSubscription = () => {
  const qc = useQueryClient()
  const update = useUseCase((c) => c.notificationSubscriptionRepository.update)
  return useMutation({
    mutationFn: async ({ id, input }: Args) => R.getOrThrow(await update(id, input)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['notifications', 'mine'] })
      toast.success('Subscription updated')
    },
  })
}
