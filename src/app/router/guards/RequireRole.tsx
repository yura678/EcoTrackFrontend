import type { ReactNode } from 'react'
import { useAuthStatus, useHasAnyRole } from '@stores/session.store'
import { ForbiddenState } from '@/shared/feedback/ForbiddenState'
import { LoadingState } from '@/shared/feedback/LoadingState'

interface Props {
  readonly anyOf: readonly string[]
  readonly children?: ReactNode
}

export const RequireRole = ({ anyOf, children }: Props) => {
  const status = useAuthStatus()
  const allowed = useHasAnyRole(anyOf)
  if (status === 'loading') return <LoadingState />
  if (!allowed) return <ForbiddenState />
  return <>{children}</>
}
