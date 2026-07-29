import type { IpcResult } from '@shared/ipc/result'

export class QTheraError extends Error {
  code: string
  recoverable: boolean
  details?: string
  constructor(code: string, message: string, recoverable: boolean, details?: string) {
    super(message)
    this.name = 'QTheraError'
    this.code = code
    this.recoverable = recoverable
    this.details = details
  }
}

// Unwraps an IpcResult, throwing a typed error on failure so React Query can
// route it into error state.
export async function unwrap<T>(promise: Promise<IpcResult<T>>): Promise<T> {
  const result = await promise
  if (result.ok) return result.data
  throw new QTheraError(result.error.code, result.error.message, result.error.recoverable, result.error.details)
}

// Convenience accessor with a helpful error if the bridge is missing (e.g. when
// a component is rendered outside Electron during a unit test without a mock).
export function api() {
  if (typeof window === 'undefined' || !window.qthera) {
    throw new QTheraError('BRIDGE_UNAVAILABLE', 'The Q-Thera desktop bridge is unavailable.', false)
  }
  return window.qthera
}
