import { useQuery } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'

export const useInvitationPreview = (token: string | null) => {
  const invoke = useUseCase((c) => c.usersRepository.getInvitationPreview)
  return useQuery({
    queryKey: ['invitations', 'preview', token],
    queryFn: async () => R.getOrThrow(await invoke(token!)),
    enabled: !!token,
    retry: false,
    staleTime: 60_000,
    meta: { silentErrors: true },
  })
}
