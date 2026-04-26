import { Link } from 'react-router-dom'
import { Button } from '@/shared/ui/button'

export const NotFoundPage = () => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-center">
    <h1 className="text-5xl font-bold tracking-tight">404</h1>
    <p className="text-muted-foreground max-w-md">The page you are looking for does not exist.</p>
    <Button asChild>
      <Link to="/">Back to dashboard</Link>
    </Button>
  </div>
)
