import { describe, expect, it } from 'vitest'
import {
  formatClock,
  formatDuration,
  formatDurationLong,
  initialsFromName,
  formatPercent
} from '@shared/utilities/format'
import { labelFor } from '@shared/domain/enums'

describe('format utilities', () => {
  it('formats a duration of 754 seconds as 12:34', () => {
    expect(formatDuration(754)).toBe('12:34')
    expect(formatDurationLong(754)).toBe('12 min 34 sec')
    expect(formatClock(754)).toBe('00:12:34')
  })

  it('handles invalid durations gracefully', () => {
    expect(formatDuration(-1)).toBe('—')
    expect(formatDuration(NaN)).toBe('—')
  })

  it('derives initials from names', () => {
    expect(initialsFromName('Maya K.')).toBe('MK')
    expect(initialsFromName('Kojo')).toBe('KO')
  })

  it('formats percentages and null values', () => {
    expect(formatPercent(80)).toBe('80%')
    expect(formatPercent(null)).toBe('—')
  })
})

describe('enum labels use neutral clinical language', () => {
  it('labels simulated data as prototype', () => {
    expect(labelFor('simulated')).toBe('Prototype / Simulated Data')
  })
  it('labels review + reflection states in plain language', () => {
    expect(labelFor('awaiting_review')).toBe('Awaiting review')
    expect(labelFor('ended_early')).toBe('Ended early')
  })
  it('falls back to a dash for empty values', () => {
    expect(labelFor(undefined)).toBe('—')
    expect(labelFor(null)).toBe('—')
  })
})
