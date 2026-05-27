import { Link } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Button } from '@/shared/ui/button'
import { PageHeader } from '@/shared/layout/PageHeader'
import { Map, Gauge, ShieldAlert, Building2 } from 'lucide-react'
import { useCurrentUser } from '@stores/session.store'

interface ShortcutProps {
  readonly to: string
  readonly title: string
  readonly description: string
  readonly icon: typeof Map
}

const Shortcut = ({ to, title, description, icon: Icon }: ShortcutProps) => (
  <Card>
    <CardHeader>
      <CardTitle className="flex items-center gap-2 text-lg">
        <Icon className="size-5 text-primary" /> {title}
      </CardTitle>
      <CardDescription>{description}</CardDescription>
    </CardHeader>
    <CardContent>
      <Button asChild variant="outline" size="sm">
        <Link to={to}>Open</Link>
      </Button>
    </CardContent>
  </Card>
)

export default function DashboardPage() {
  const email = useCurrentUser()?.email
  return (
    <>
      <PageHeader title="Dashboard" description={email ? `Welcome back, ${email}` : 'Welcome'} />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Shortcut to="/heatmap" title="Emissions heatmap" description="Visualize current pollutant intensity" icon={Map} />
        <Shortcut to="/measurements" title="Measurements" description="Browse measurement records" icon={Gauge} />
        <Shortcut to="/notifications" title="Compliance" description="Open events & exceedances" icon={ShieldAlert} />
        <Shortcut to="/sites" title="Assets" description="Sites & installations" icon={Building2} />
      </div>
    </>
  )
}
