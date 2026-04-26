import { Skeleton } from '@/shared/ui/skeleton'

export const LoadingState = () => (
  <div className="space-y-3 p-2">
    <Skeleton className="h-6 w-1/3" />
    <Skeleton className="h-4 w-2/3" />
    <Skeleton className="h-4 w-1/2" />
    <Skeleton className="h-48 w-full" />
  </div>
)
