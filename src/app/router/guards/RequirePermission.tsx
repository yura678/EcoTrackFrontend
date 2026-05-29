import type { ReactNode } from 'react'
import { useAuthStatus, useHasPermission } from '@stores/session.store'
import { ForbiddenState } from '@/shared/feedback/ForbiddenState'
import { LoadingState } from '@/shared/feedback/LoadingState'

interface Props {
  readonly permission: string
  readonly children?: ReactNode
}

export const RequirePermission = ({ permission, children }: Props) => {
  const status = useAuthStatus()
  const allowed = useHasPermission(permission)
  if (status === 'loading') return <LoadingState />
  if (!allowed) return <ForbiddenState />
  return <>{children}</>
}
