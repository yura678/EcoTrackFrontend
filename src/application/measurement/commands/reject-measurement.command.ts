import type { Id } from '@domain/shared'
import type { MeasurementRepository } from '../ports/MeasurementRepository'

export interface RejectMeasurementInput {
  readonly id: Id<'Measurement'>
  readonly reason: string
}

export const rejectMeasurementCommand =
  (repo: MeasurementRepository) =>
  ({ id, reason }: RejectMeasurementInput) =>
    repo.reject(id, reason)
