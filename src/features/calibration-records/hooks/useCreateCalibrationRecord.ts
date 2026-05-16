import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useUseCase } from '@app/di/container'
import type { CalibrationRecordInput } from '@application/calibration-record/ports/CalibrationRecordRepository'
import type { Id } from '@domain/shared'
import { Result as R } from '@domain/shared/result'

interface Args {
  readonly deviceId: Id<'MonitoringDevice'>
  readonly input: CalibrationRecordInput
}

export const useCreateCalibrationRecord = () => {
  const qc = useQueryClient()
  const create = useUseCase((c) => c.calibrationRecordRepository.create)
  return useMutation({
    mutationFn: async ({ deviceId, input }: Args) =>
      R.getOrThrow(await create(deviceId, input)),
    onSuccess: (_record, { deviceId }) => {
      void qc.invalidateQueries({ queryKey: ['devices', deviceId, 'calibrations'] })
      toast.success('Calibration recorded')
    },
  })
}
