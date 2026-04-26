import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { objectToSearchParams } from '@/shared/lib/search-params'

export const useSearchParamsState = <T extends object>(
  parse: (params: URLSearchParams) => T,
): readonly [T, (next: Partial<T>) => void] => {
  const [searchParams, setSearchParams] = useSearchParams()
  const value = useMemo(() => parse(searchParams), [parse, searchParams])
  const update = useCallback(
    (next: Partial<T>) => {
      const current = parse(searchParams)
      const merged = { ...current, ...next }
      setSearchParams(objectToSearchParams(merged), { replace: true })
    },
    [parse, searchParams, setSearchParams],
  )
  return [value, update] as const
}
