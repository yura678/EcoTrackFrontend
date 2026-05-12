import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'

// Shared list-of-IED-categories query — 5min staleTime since the catalog rarely changes.
// Used by InstallationFormDialog and IedCategoriesPage.
export const useIedCategoriesQuery = () => {
  const fetch = useUseCase((c) => c.iedCategoryRepository.listAll)
  return useQuery({
    queryKey: ['ied-categories', 'list'],
    queryFn: async () => R.getOrThrow(await fetch()),
    staleTime: 5 * 60_000,
  })
}
