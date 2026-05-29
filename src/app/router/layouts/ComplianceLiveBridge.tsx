import { useAuthStatus } from '@stores/session.store'
import { useComplianceLiveUpdates } from '@features/compliance/hooks/useComplianceLiveUpdates'

// Invisible bridge that wires the compliance SignalR hub at the layout level so toasts
// fire on any authenticated page, not only when the notifications page is mounted. Splitting
// it out keeps the hook from forcing AppLayout to depend on the session store directly.
const Inner = () => {
  useComplianceLiveUpdates()
  return null
}

export const ComplianceLiveBridge = () => {
  const status = useAuthStatus()
  // The hub authenticates with the user's access token, so wait for the session to be
  // resolved before kicking off the connection. Otherwise the first connect attempt would
  // fire without a token and 401, then reconnect once the token lands.
  if (status !== 'authenticated') return null
  return <Inner />
}
