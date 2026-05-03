import type {
  CreateNotificationSubscriptionInput,
  NotificationSubscriptionRepository,
  UpdateNotificationSubscriptionInput,
} from '@application/notification-subscription/ports/NotificationSubscriptionRepository'
import { Ok } from '@domain/shared/result'
import { Id } from '@domain/shared/id'
import type { ComplianceEventType } from '@domain/compliance'
import type { NotificationChannel, NotificationSubscription } from '@domain/notification'
import { http } from '@infrastructure/http/axios-client'
import { unwrap } from '@infrastructure/http/unwrap-result'

interface NotificationSubscriptionDto {
  readonly id: string
  readonly userId: string
  readonly channel: NotificationChannel
  readonly email: string | null
  readonly webhookUrl: string | null
  readonly hasWebhookSecret: boolean
  readonly eventTypes: readonly ComplianceEventType[] | null
  readonly emissionSourceIds: readonly string[] | null
  readonly isEnabled: boolean
  readonly createdAt: string
  readonly updatedAt: string | null
}

const toSubscription = (dto: NotificationSubscriptionDto): NotificationSubscription => ({
  id: Id<'NotificationSubscription'>(dto.id),
  userId: Id<'User'>(dto.userId),
  channel: dto.channel,
  email: dto.email,
  webhookUrl: dto.webhookUrl,
  hasWebhookSecret: dto.hasWebhookSecret,
  eventTypes: dto.eventTypes ?? [],
  emissionSourceIds: (dto.emissionSourceIds ?? []).map((id) => Id<'EmissionSource'>(id)),
  isEnabled: dto.isEnabled,
  createdAt: new Date(dto.createdAt),
  updatedAt: dto.updatedAt ? new Date(dto.updatedAt) : null,
})

// Backend treats null arrays as "match all" — we send null when the user picked all events / all
// sources so the contract stays explicit.
const arrayOrNull = <T>(xs: readonly T[]): readonly T[] | null => (xs.length === 0 ? null : xs)

const toCreateBody = (input: CreateNotificationSubscriptionInput) => ({
  channel: input.channel,
  email: input.email,
  webhookUrl: input.webhookUrl,
  webhookSecret: input.webhookSecret,
  eventTypes: arrayOrNull(input.eventTypes),
  emissionSourceIds: arrayOrNull(input.emissionSourceIds),
})

const toUpdateBody = (input: UpdateNotificationSubscriptionInput) => ({
  email: input.email,
  webhookUrl: input.webhookUrl,
  // Empty string would overwrite the stored secret with empty — strip to keep current.
  webhookSecret:
    input.webhookSecret && input.webhookSecret.length > 0 ? input.webhookSecret : undefined,
  eventTypes: arrayOrNull(input.eventTypes),
  emissionSourceIds: arrayOrNull(input.emissionSourceIds),
  isEnabled: input.isEnabled,
})

export const notificationSubscriptionRepository: NotificationSubscriptionRepository = {
  async listMine() {
    const res = await http.get<readonly NotificationSubscriptionDto[]>('/notification-subscriptions')
    const r = unwrap<readonly NotificationSubscriptionDto[]>(res)
    return r.ok ? Ok(r.value.map(toSubscription)) : r
  },
  async getById(id) {
    const res = await http.get<NotificationSubscriptionDto>(`/notification-subscriptions/${id}`)
    const r = unwrap<NotificationSubscriptionDto>(res)
    return r.ok ? Ok(toSubscription(r.value)) : r
  },
  async create(input) {
    const res = await http.post<NotificationSubscriptionDto>(
      '/notification-subscriptions',
      toCreateBody(input),
    )
    const r = unwrap<NotificationSubscriptionDto>(res)
    return r.ok ? Ok(toSubscription(r.value)) : r
  },
  async update(id, input) {
    const res = await http.put<NotificationSubscriptionDto>(
      `/notification-subscriptions/${id}`,
      toUpdateBody(input),
    )
    const r = unwrap<NotificationSubscriptionDto>(res)
    return r.ok ? Ok(toSubscription(r.value)) : r
  },
  async delete(id) {
    const res = await http.delete<NotificationSubscriptionDto>(`/notification-subscriptions/${id}`)
    const r = unwrap<NotificationSubscriptionDto>(res)
    return r.ok ? Ok(toSubscription(r.value)) : r
  },
}
