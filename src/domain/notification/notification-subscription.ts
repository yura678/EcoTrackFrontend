import type { Id } from '@domain/shared'
import type { ComplianceEventType } from '@domain/compliance'

export type NotificationChannel = 'Email' | 'Webhook'

export interface NotificationSubscription {
  readonly id: Id<'NotificationSubscription'>
  readonly userId: Id<'User'>
  readonly channel: NotificationChannel
  readonly email: string | null
  readonly webhookUrl: string | null
  readonly hasWebhookSecret: boolean
  // Empty array means "match all event types" (backend models this as null).
  readonly eventTypes: readonly ComplianceEventType[]
  // Empty array means "match all emission sources" (backend models this as null).
  readonly emissionSourceIds: readonly Id<'EmissionSource'>[]
  readonly isEnabled: boolean
  readonly createdAt: Date
  readonly updatedAt: Date | null
}

export const subscriptionTarget = (s: NotificationSubscription): string =>
  s.channel === 'Email' ? s.email ?? '' : s.webhookUrl ?? ''
