import type { Id, Result } from '@domain/shared'
import type { ComplianceEventType } from '@domain/compliance'
import type { NotificationChannel, NotificationSubscription } from '@domain/notification'

export interface CreateNotificationSubscriptionInput {
  readonly channel: NotificationChannel
  readonly email?: string
  readonly webhookUrl?: string
  readonly webhookSecret?: string
  readonly eventTypes: readonly ComplianceEventType[]
  readonly emissionSourceIds: readonly Id<'EmissionSource'>[]
}

export interface UpdateNotificationSubscriptionInput {
  readonly email?: string
  readonly webhookUrl?: string
  // Omit or send empty to keep the current secret untouched.
  readonly webhookSecret?: string
  readonly eventTypes: readonly ComplianceEventType[]
  readonly emissionSourceIds: readonly Id<'EmissionSource'>[]
  readonly isEnabled: boolean
}

export interface NotificationSubscriptionRepository {
  listMine(): Promise<Result<readonly NotificationSubscription[]>>
  getById(id: Id<'NotificationSubscription'>): Promise<Result<NotificationSubscription>>
  create(input: CreateNotificationSubscriptionInput): Promise<Result<NotificationSubscription>>
  update(
    id: Id<'NotificationSubscription'>,
    input: UpdateNotificationSubscriptionInput,
  ): Promise<Result<NotificationSubscription>>
  delete(id: Id<'NotificationSubscription'>): Promise<Result<NotificationSubscription>>
}
