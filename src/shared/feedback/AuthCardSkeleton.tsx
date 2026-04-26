import { Card, CardContent, CardHeader } from '@/shared/ui/card'
import { Skeleton } from '@/shared/ui/skeleton'

// Fallback for auth pages while their lazy chunk loads. Mirrors the real auth Card
// (header + two labelled inputs + a submit button + a row of links) so swapping the skeleton
// for the actual form causes no layout shift.
export const AuthCardSkeleton = () => (
  <Card>
    <CardHeader className="space-y-2">
      <Skeleton className="h-6 w-24" />
      <Skeleton className="h-4 w-64 max-w-full" />
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="space-y-2">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-9 w-full" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-9 w-full" />
      </div>
      <Skeleton className="h-9 w-full" />
      <div className="flex justify-between gap-2">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-16" />
      </div>
    </CardContent>
  </Card>
)
