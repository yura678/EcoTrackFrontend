import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useUseCase, container } from '@app/di/container'
import { Result as R } from '@domain/shared/result'

// Backend invalidates ALL refresh tokens for the user, including the one this SPA is using.
// After the call we mirror the Topbar logout flow: clear local storage + cache, redirect
// to /login. Without that the next API request would 401, the refresh would also 401
// (token revoked), and the user would be bounced anyway — better to do it deterministically.
export const useRevokeAllSessions = () => {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const revokeAll = useUseCase((c) => c.profileRepository.revokeAllSessions)
  return useMutation({
    mutationFn: async () => R.getOrThrow(await revokeAll()),
    onSuccess: () => {
      container.tokenStorage.clear()
      qc.clear()
      toast.success('Signed out from all devices')
      navigate('/login', { replace: true })
    },
  })
}
