import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { CalibrationRecordInput } from '@application/calibration-record/ports/CalibrationRecordRepository'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Args {
  readonly id: Id<'CalibrationRecord'>
  readonly deviceId: Id<'MonitoringDevice'>
  readonly input: CalibrationRecordInput
}

export const useUpdateCalibrationRecord = () => {
  const qc = useQueryClient()
  const update = useUseCase((c) => c.calibrationRecordRepository.update)
  return useMutation({
    mutationFn: async ({ id, input }: Args) => R.getOrThrow(await update(id, input)),
    onSuccess: (record, { deviceId }) => {
      qc.setQueryData(['calibrations', 'detail', record.id], record)
      void qc.invalidateQueries({ queryKey: ['devices', deviceId, 'calibrations'] })
      toast.success('Calibration updated')
    },
  })
}
