// Structured IPC result envelope. Every handler returns one of these so the
// renderer can render safe, typed errors instead of throwing across the bridge.

export interface IpcErrorShape {
  code: string
  message: string
  recoverable: boolean
  details?: string
}

export type IpcResult<T> = { ok: true; data: T } | { ok: false; error: IpcErrorShape }

export function ok<T>(data: T): IpcResult<T> {
  return { ok: true, data }
}

export function err(
  code: string,
  message: string,
  recoverable = true,
  details?: string
): IpcResult<never> {
  return { ok: false, error: { code, message, recoverable, details } }
}

export const ERROR_CODES = {
  VALIDATION: 'VALIDATION_ERROR',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  DB_UNAVAILABLE: 'DB_UNAVAILABLE',
  CONFLICT: 'CONFLICT',
  EXPORT_FAILED: 'EXPORT_FAILED',
  IMPORT_FAILED: 'IMPORT_FAILED',
  INTERNAL: 'INTERNAL_ERROR'
} as const
