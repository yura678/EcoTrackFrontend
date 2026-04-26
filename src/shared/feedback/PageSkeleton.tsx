import { Skeleton } from '@/shared/ui/skeleton'

// Fallback for authenticated pages while their lazy chunk loads. Rendered inside AppLayout's
// content area, so the sidebar and top bar stay put and only the page body shows the skeleton.
// Mirrors the common page shape: a PageHeader (title + description) followed by a content block.
export const PageSkeleton = () => (
  <div className="space-y-6">
    <div className="space-y-2">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-80 max-w-full" />
    </div>
    <Skeleton className="h-64 w-full" />
  </div>
)
