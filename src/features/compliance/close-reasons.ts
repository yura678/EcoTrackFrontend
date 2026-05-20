// Resolution reasons offered when closing a compliance event (single or bulk). `as const` so it
// can drive a zod enum. Kept in its own module so the dialog components stay component-only
// exports (Fast Refresh requirement).
export const REASONS = ['SensorFault', 'DataGap', 'TrueExceedance', 'OperatorAction', 'Other'] as const
