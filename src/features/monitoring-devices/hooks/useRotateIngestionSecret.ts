import { useMutation } from '@tanstack/react-query'
import { useUseCase } from '@app/di/container'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

// Deliberately no success toast — the secret is shown exactly once and the call site
// surfaces it in a dedicated dialog. Surfacing it via toast would risk the user missing
// the value before it disappears.
export const useRotateIngestionSecret = () => {
  const rotate = useUseCase((c) => c.monitoringDeviceRepository.rotateIngestionSecret)
  return useMutation({
    mutationFn: async (id: Id<'MonitoringDevice'>) => R.getOrThrow(await rotate(id)),
  })
}
