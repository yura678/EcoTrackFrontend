import { Construction } from 'lucide-react'
import { PageHeader } from '@/shared/layout/PageHeader'
import { EmptyState } from './EmptyState'

interface Props {
  readonly title: string
  readonly description?: string
}

export const FeaturePlaceholder = ({ title, description }: Props) => (
  <>
    <PageHeader title={title} description={description ?? 'This feature is part of the planned implementation.'} />
    <EmptyState
      title="Coming soon"
      description="The CQRS use cases and presentational components for this feature are scaffolded under the matching application/* and features/* folders. Wiring full CRUD UI is on the project roadmap."
      icon={<Construction className="size-12" />}
    />
  </>
)
