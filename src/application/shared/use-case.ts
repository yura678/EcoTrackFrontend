import type { Result } from '@domain/shared'

export type UseCase<Input, Output> = (input: Input) => Promise<Result<Output>>

export type ParameterlessUseCase<Output> = () => Promise<Result<Output>>
