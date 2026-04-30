export type SeverityLevel = 'green' | 'warning' | 'exceedance' | 'unknown'

export const SEVERITY_LEVELS: readonly SeverityLevel[] = ['green', 'warning', 'exceedance', 'unknown']

export const parseSeverityLevel = (raw: string | null | undefined): SeverityLevel => {
  if (!raw) return 'unknown'
  const lower = raw.toLowerCase()
  return (SEVERITY_LEVELS as readonly string[]).includes(lower) ? (lower as SeverityLevel) : 'unknown'
}
