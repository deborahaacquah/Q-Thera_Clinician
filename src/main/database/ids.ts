import { randomUUID } from 'crypto'

export function newId(prefix: string): string {
  return `${prefix}-${randomUUID().slice(0, 8)}`
}

export function nowIso(): string {
  return new Date().toISOString()
}
