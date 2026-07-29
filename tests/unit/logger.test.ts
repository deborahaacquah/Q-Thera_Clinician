// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { logger } from '../../src/main/logging/logger'

describe('redacted logger', () => {
  afterEach(() => vi.restoreAllMocks())

  it('never writes patient note/message content to logs', () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    logger.info('note.create', {
      content: 'Patient said something sensitive and identifying',
      learningStatement: 'I can speak even when my heart is racing',
      patientName: 'Maya K.'
    })
    const output = spy.mock.calls.map((c) => c.join(' ')).join('\n')
    expect(output).toContain('[redacted]')
    expect(output).not.toContain('Maya K.')
    expect(output).not.toContain('heart is racing')
  })

  it('keeps safe technical fields like channel and code', () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    logger.info('session.open', { channel: 'sessions:getDetail', sessionId: 'sess-1' })
    const output = spy.mock.calls.map((c) => c.join(' ')).join('\n')
    expect(output).toContain('sessions:getDetail')
    expect(output).toContain('sess-1')
  })
})
