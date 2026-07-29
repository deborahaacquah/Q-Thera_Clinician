// Redacted logger for the prototype. Deliberately avoids patient content:
// callers pass structured metadata that is scrubbed of free-text clinical
// fields before anything reaches stdout. A production logging interface would
// forward these structured events to a real sink.

const REDACTED_KEYS = new Set([
  'content',
  'body',
  'note',
  'learning',
  'learningStatement',
  'actualOutcome',
  'predictionText',
  'reflection',
  'password',
  'passwordHash',
  'message',
  'displayName',
  'patientName',
  'safetyBehaviours',
  'noteToClinician'
])

// Keys that are safe technical strings even though they share a name with a
// redacted field in another context (e.g. an error's `message`).
type LogMeta = Record<string, unknown>

function scrub(meta: LogMeta | undefined, allowMessage = false): LogMeta {
  if (!meta) return {}
  const out: LogMeta = {}
  for (const [key, value] of Object.entries(meta)) {
    if (key === 'message' && allowMessage) {
      out[key] = value
      continue
    }
    if (REDACTED_KEYS.has(key)) {
      out[key] = '[redacted]'
    } else if (typeof value === 'string' && value.length > 120) {
      out[key] = '[redacted:long-string]'
    } else {
      out[key] = value
    }
  }
  return out
}

export interface Logger {
  info(event: string, meta?: LogMeta): void
  warn(event: string, meta?: LogMeta): void
  error(event: string, meta?: LogMeta): void
}

function emit(level: string, event: string, meta: LogMeta): void {
  const line = {
    level,
    event,
    at: new Date().toISOString(),
    ...meta
  }
  // eslint-disable-next-line no-console
  console[level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'log'](
    `[qthera] ${JSON.stringify(line)}`
  )
}

export const logger: Logger = {
  info: (event, meta) => emit('info', event, scrub(meta)),
  warn: (event, meta) => emit('warn', event, scrub(meta, true)),
  error: (event, meta) => emit('error', event, scrub(meta, true))
}
