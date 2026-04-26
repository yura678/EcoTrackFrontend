import { useRouteError, useNavigate } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/shared/ui/button'

export const RouteErrorBoundary = () => {
  const err = useRouteError() as Error
  const navigate = useNavigate()
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-center p-6">
      <AlertTriangle className="size-12 text-destructive" />
      <h2 className="text-2xl font-semibold">Something went wrong</h2>
      <p className="text-muted-foreground max-w-md">{err?.message ?? 'Unexpected error.'}</p>
      <div className="flex gap-2 mt-2">
        <Button variant="outline" onClick={() => navigate(-1)}>Go back</Button>
        <Button onClick={() => location.reload()}>Reload</Button>
      </div>
    </div>
  )
}
