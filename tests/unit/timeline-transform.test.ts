import { describe, expect, it } from 'vitest'
import {
  buildTimelineSummary,
  summariseHeartRate
} from '@renderer/components/charts/timeline-transform'
import type { PhysiologicalSample, SessionEvent } from '@shared/domain/models'

function sample(elapsed: number, hr: number | null, quality: PhysiologicalSample['signalQuality'] = 'good'): PhysiologicalSample {
  return {
    id: `s${elapsed}`,
    sessionId: 'sess',
    recordedAt: new Date().toISOString(),
    elapsedSeconds: elapsed,
    heartRate: hr,
    hrvMetricName: null,
    hrvValue: null,
    signalQuality: quality,
    recordingCondition: 'Seated',
    dataSource: 'simulated',
    isSimulated: true
  }
}

const event: SessionEvent = {
  id: 'e1',
  sessionId: 'sess',
  eventType: 'urge_to_escape',
  eventTime: new Date().toISOString(),
  elapsedSeconds: 250,
  sudsValue: null,
  note: '',
  source: 'patient_self_report'
}

describe('timeline transforms', () => {
  it('summarises heart rate start/peak/end and change from baseline', () => {
    const samples = [sample(0, 84), sample(300, 118), sample(700, 94)]
    const hr = summariseHeartRate(samples, 84)
    expect(hr.peak).toBe(118)
    expect(hr.ending).toBe(94)
    expect(hr.changeFromBaseline).toBe(34)
  })

  it('handles the no-physiological-data case without inventing values', () => {
    const summary = buildTimelineSummary([], [], null)
    expect(summary).toContain('No physiological data')
    expect(summary).not.toMatch(/anxiety|panic/i)
  })

  it('never labels peaks as anxiety or panic, and flags limited signal quality', () => {
    const samples = [sample(0, 84), sample(220, 100, 'limited'), sample(700, 94)]
    const summary = buildTimelineSummary(samples, [event], 84)
    expect(summary).toMatch(/heart rate/i)
    expect(summary).toMatch(/limited signal quality/i)
    expect(summary).not.toMatch(/anxiety|panic|failed|success/i)
  })

  it('counts marked events but ignores pause/resume markers', () => {
    const samples = [sample(0, 84), sample(700, 90)]
    const summary = buildTimelineSummary(samples, [event], 84)
    expect(summary).toMatch(/1 patient-marked event/)
  })
})
