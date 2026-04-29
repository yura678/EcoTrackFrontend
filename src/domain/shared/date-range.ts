export interface DateRange {
  readonly from: Date
  readonly to: Date
}

export const dayInMs = 24 * 60 * 60 * 1000

export const rangeInDays = (r: DateRange): number => {
  return Math.ceil((r.to.getTime() - r.from.getTime()) / dayInMs)
}

export const isValidRange = (r: DateRange): boolean => r.from.getTime() < r.to.getTime()
