export interface Coordinates {
  readonly lat: number
  readonly lng: number
}

export const Coordinates = (lat: number, lng: number): Coordinates => ({ lat, lng })

export const isValidCoordinates = (c: { lat: number | null; lng: number | null }): c is Coordinates => {
  return (
    typeof c.lat === 'number' &&
    typeof c.lng === 'number' &&
    Number.isFinite(c.lat) &&
    Number.isFinite(c.lng) &&
    c.lat >= -90 &&
    c.lat <= 90 &&
    c.lng >= -180 &&
    c.lng <= 180
  )
}
