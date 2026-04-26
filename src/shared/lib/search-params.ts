// Serialize a flat object into URLSearchParams-ready string entries. Skips null/undefined and
// empty strings (so a cleared filter drops out of the URL instead of leaving `?key=`),
// serializes Date as ISO, and stringifies primitives. Shared by useSearchParamsState and the
// filter pages so the encoding stays identical everywhere.
export const objectToSearchParams = (value: object): Record<string, string> => {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(value)) {
    if (v === '' || v === null || v === undefined) continue
    out[k] = v instanceof Date ? v.toISOString() : String(v)
  }
  return out
}
