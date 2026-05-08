import { useQuery } from '@tanstack/react-query'
import { useActiveEnterpriseId } from '@stores/session.store'
import { useUseCase } from '@app/di/container'
import { Result as R } from '@domain/shared/result'
import { Label } from '@/shared/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'

interface Props {
  readonly value: string
  readonly onChange: (siteId: string) => void
}

export const SitePicker = ({ value, onChange }: Props) => {
  const enterpriseId = useActiveEnterpriseId()
  const fetch = useUseCase((c) => c.siteRepository.listForEnterprise)
  const { data = [] } = useQuery({
    queryKey: ['sites', 'list', enterpriseId],
    queryFn: async () => R.getOrThrow(await fetch(enterpriseId!)),
    enabled: enterpriseId !== null,
    staleTime: 60_000,
  })
  return (
    <div className="space-y-1 max-w-sm mb-4">
      <Label>Site</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger>
          <SelectValue placeholder="Choose site…" />
        </SelectTrigger>
        <SelectContent>
          {data.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
