import { useMemo, useState } from 'react'
import {
  CartesianGrid,
  Line,
  ComposedChart,
  ReferenceArea,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend
} from 'recharts'
import type { PhaseBand, PhysiologicalSample, SessionEvent, SudsRating } from '@shared/domain/models'
import { labelFor } from '@shared/domain/enums'
import { formatClock } from '@shared/utilities/format'
import { buildTimelineSummary } from './timeline-transform'

const PHASE_COLORS: Record<string, string> = {
  baseline: '#F1EEFF',
  exposure: '#E7E1FF',
  pause: '#FBE7DE',
  recovery: '#EAF0E9',
  reflection: '#F8F6FF'
}

interface Props {
  durationSeconds: number
  suds: SudsRating[]
  physiological: PhysiologicalSample[]
  events: SessionEvent[]
  phaseBands: PhaseBand[]
  baselineHeartRate: number | null
}

interface ChartRow {
  t: number
  suds?: number | null
  hr?: number | null
  hrv?: number | null
}

export function SessionTimelineChart({
  durationSeconds,
  suds,
  physiological,
  events,
  phaseBands,
  baselineHeartRate
}: Props) {
  const [show, setShow] = useState({ phases: true, hr: true, hrv: false, suds: true, events: true })

  const data = useMemo<ChartRow[]>(() => {
    const map = new Map<number, ChartRow>()
    const ensure = (t: number) => {
      if (!map.has(t)) map.set(t, { t })
      return map.get(t)!
    }
    for (const s of suds) ensure(s.elapsedSeconds).suds = s.value
    for (const p of physiological) {
      const row = ensure(p.elapsedSeconds)
      row.hr = p.heartRate
      if (p.hrvValue !== null) row.hrv = p.hrvValue
    }
    return Array.from(map.values()).sort((a, b) => a.t - b.t)
  }, [suds, physiological])

  const summary = useMemo(
    () => buildTimelineSummary(physiological, events, baselineHeartRate),
    [physiological, events, baselineHeartRate]
  )

  const toggle = (key: keyof typeof show) => setShow((s) => ({ ...s, [key]: !s[key] }))

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Chart layers">
        {(
          [
            ['phases', 'Phases'],
            ['hr', 'Heart rate'],
            ['hrv', 'HRV'],
            ['suds', 'SUDS'],
            ['events', 'Events']
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => toggle(key)}
            aria-pressed={show[key]}
            className={`qt-pill border ${
              show[key] ? 'border-brand-primary bg-brand-lavender text-brand-primary' : 'border-line text-ink-muted'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#EFEEF3" />
            {show.phases &&
              phaseBands.map((band, i) => (
                <ReferenceArea
                  key={i}
                  x1={band.startSeconds}
                  x2={band.endSeconds}
                  fill={PHASE_COLORS[band.phase]}
                  fillOpacity={0.7}
                  ifOverflow="extendDomain"
                />
              ))}
            <XAxis
              dataKey="t"
              type="number"
              domain={[0, durationSeconds]}
              tickFormatter={(v) => formatClock(Number(v))}
              tick={{ fontSize: 11, fill: '#8A8997' }}
              stroke="#E4E3E8"
            />
            <YAxis
              yAxisId="suds"
              domain={[0, 10]}
              tick={{ fontSize: 11, fill: '#5B3FD6' }}
              stroke="#E4E3E8"
              label={{ value: 'SUDS (0–10)', angle: -90, position: 'insideLeft', fontSize: 11, fill: '#5B3FD6' }}
            />
            <YAxis
              yAxisId="hr"
              orientation="right"
              domain={[50, 170]}
              tick={{ fontSize: 11, fill: '#556B52' }}
              stroke="#E4E3E8"
              label={{ value: 'Heart rate (bpm)', angle: 90, position: 'insideRight', fontSize: 11, fill: '#556B52' }}
            />
            <Tooltip
              formatter={(value, name) => [value as number, name as string]}
              labelFormatter={(v) => `Time ${formatClock(Number(v))}`}
              contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #E4E3E8' }}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {show.hr && (
              <Line
                yAxisId="hr"
                type="monotone"
                dataKey="hr"
                name="Heart rate (bpm)"
                stroke="#556B52"
                strokeWidth={2}
                connectNulls={false}
                dot={{ r: 2 }}
              />
            )}
            {show.hrv && (
              <Line
                yAxisId="hr"
                type="monotone"
                dataKey="hrv"
                name="HRV (RMSSD)"
                stroke="#4069A8"
                strokeWidth={1.5}
                strokeDasharray="4 3"
                connectNulls
                dot={false}
              />
            )}
            {show.suds && (
              <Line
                yAxisId="suds"
                type="monotone"
                dataKey="suds"
                name="SUDS (0–10)"
                stroke="#5B3FD6"
                strokeWidth={2.5}
                connectNulls
                dot={{ r: 3 }}
              />
            )}
            {show.events &&
              events
                .filter((e) => e.eventType !== 'pause' && e.eventType !== 'resume')
                .map((e) => (
                  <ReferenceDot
                    key={e.id}
                    yAxisId="suds"
                    x={e.elapsedSeconds}
                    y={9.5}
                    r={5}
                    fill="#C96F4A"
                    stroke="#fff"
                  />
                ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {show.events && (
        <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-ink-secondary">
          {events
            .filter((e) => e.eventType !== 'pause' && e.eventType !== 'resume')
            .map((e) => (
              <li key={e.id} className="flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rounded-full bg-clinical-terracotta" aria-hidden />
                <span className="tabular">{formatClock(e.elapsedSeconds)}</span> — {labelFor(e.eventType)}
              </li>
            ))}
        </ul>
      )}

      {/* Screen-reader + printable text summary. Neutral language only. */}
      <p className="mt-3 rounded-lg bg-brand-lavender-light p-3 text-sm text-ink-secondary">{summary}</p>
    </div>
  )
}
