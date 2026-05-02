import { z } from 'zod'
import { dayInMs } from '@domain/shared'

export const aggregationFuncSchema = z.enum(['Average', 'Max', 'Min', 'Sum', 'P95'])

export const heatmapFiltersSchema = z
  .object({
    pollutantId: z.string().uuid(),
    from: z.coerce.date(),
    to: z.coerce.date(),
    aggregation: aggregationFuncSchema.default('Average'),
  })
  .refine((v) => v.from.getTime() < v.to.getTime(), {
    path: ['to'],
    message: 'End date must be after start date',
  })
  .refine((v) => v.to.getTime() - v.from.getTime() <= 31 * dayInMs, {
    path: ['to'],
    message: 'Date range cannot exceed 31 days',
  })

export type HeatmapFiltersValues = z.infer<typeof heatmapFiltersSchema>
