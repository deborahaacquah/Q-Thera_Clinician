import type { PhysiologicalSample, SessionEvent } from '@shared/domain/models'

// Builds a neutral, descriptive text summary of a session's physiological
// trace. Deliberately never labels peaks as "anxiety" or "panic", and never
// declares success or failure.
export function buildTimelineSummary(
  physiological: PhysiologicalSample[],
  events: SessionEvent[],
  baselineHeartRate: number | null
): string {
  const hrValues = physiological.map((p) => p.heartRate).filter((v): v is number => v !== null)
  const markedEvents = events.filter((e) => e.eventType !== 'pause' && e.eventType !== 'resume')
  const limitedSamples = physiological.filter((p) => p.signalQuality === 'limited')

  if (hrValues.length === 0) {
    return `No physiological data was recorded for this session. Patient-reported and behavioural information remains available.${
      markedEvents.length ? ` ${markedEvents.length} patient-marked event(s) occurred.` : ''
    }`
  }

  const start = hrValues[0]
  const peak = Math.max(...hrValues)
  const end = hrValues[hrValues.length - 1]
  const parts: string[] = []
  parts.push(
    `Heart rate began near ${start} beats per minute, reached ${peak} and ended near ${end}.`
  )
  if (baselineHeartRate !== null) {
    const change = peak - baselineHeartRate
    parts.push(
      `Peak heart rate was ${Math.abs(change)} bpm ${change >= 0 ? 'above' : 'below'} the recorded baseline of ${baselineHeartRate} bpm.`
    )
  }
  if (markedEvents.length > 0) {
    parts.push(`${markedEvents.length} patient-marked event${markedEvents.length > 1 ? 's' : ''} occurred.`)
  }
  if (limitedSamples.length > 0) {
    parts.push('One or more intervals had limited signal quality — interpret the physiological graph cautiously.')
  }
  parts.push(
    'Physiological patterns should be interpreted alongside patient report, behaviour, movement, context and signal quality.'
  )
  return parts.join(' ')
}

export interface HeartRateChangeSummary {
  baseline: number | null
  peak: number | null
  ending: number | null
  changeFromBaseline: number | null
}

export function summariseHeartRate(
  samples: PhysiologicalSample[],
  baseline: number | null
): HeartRateChangeSummary {
  const values = samples.map((s) => s.heartRate).filter((v): v is number => v !== null)
  if (values.length === 0) {
    return { baseline, peak: null, ending: null, changeFromBaseline: null }
  }
  const peak = Math.max(...values)
  const ending = values[values.length - 1]
  return {
    baseline,
    peak,
    ending,
    changeFromBaseline: baseline !== null ? peak - baseline : null
  }
}
