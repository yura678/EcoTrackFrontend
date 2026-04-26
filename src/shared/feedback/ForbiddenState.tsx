import { ShieldOff } from 'lucide-react'

export const ForbiddenState = ({ message = 'You do not have permission to view this page.' }: { message?: string }) => (
  <div className="flex flex-col items-center justify-center text-center p-12 gap-3 text-muted-foreground">
    <ShieldOff className="size-12 text-destructive" />
    <h2 className="text-2xl font-semibold text-foreground">Permission denied</h2>
    <p className="max-w-md">{message}</p>
  </div>
)
