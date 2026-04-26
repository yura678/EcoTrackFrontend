// Viridis perceptually-uniform palette (matplotlib default since 2015).
// Safe for color-vision deficiency: low values stay readable as deep purple,
// high values fluorescent yellow, equal value steps map to equal luminance steps.
export const VIRIDIS_STOPS: Record<string, string> = {
  '0.0': '#440154',
  '0.2': '#414487',
  '0.4': '#2a788e',
  '0.6': '#22a884',
  '0.8': '#7ad151',
  '1.0': '#fde725',
}

export const VIRIDIS_CSS_GRADIENT =
  'linear-gradient(to right, #440154 0%, #414487 20%, #2a788e 40%, #22a884 60%, #7ad151 80%, #fde725 100%)'

export const percentile = (values: readonly number[], p: number): number => {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor(sorted.length * p)))
  return sorted[idx]
}
