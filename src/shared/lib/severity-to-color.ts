import type { SeverityLevel } from '@domain/compliance'

export const severityToColor = (level: SeverityLevel): string => {
  switch (level) {
    case 'green':
      return 'oklch(0.72 0.18 145)'
    case 'warning':
      return 'oklch(0.78 0.17 80)'
    case 'exceedance':
      return 'oklch(0.62 0.23 27)'
    case 'unknown':
    default:
      return 'oklch(0.7 0.01 286)'
  }
}

export const severityLabel = (level: SeverityLevel): string => {
  switch (level) {
    case 'green':
      return 'Compliant'
    case 'warning':
      return 'Warning'
    case 'exceedance':
      return 'Exceedance'
    case 'unknown':
    default:
      return 'No limit'
  }
}
