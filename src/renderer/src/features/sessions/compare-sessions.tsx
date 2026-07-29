import { useMemo, useState, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { GitCompareArrows } from 'lucide-react'
import { useCompareSessions, useSessions } from '../../hooks/queries'
import { LoadingSkeleton, ErrorState, EmptyState } from '../../components/feedback/states'
import { PageHeader, StatusPill, SimulatedDataBadge } from '../../components/common/primitives'
import { LikelihoodChart } from '../../components/charts/simple-charts'
import type { ExposureSession, SessionDetailBundle } from '@shared/domain/models'
import { formatDate, formatDurationLong } from '@shared/utilities/format'

const MAX_COMPARE = 5

interface ComparisonRow {
  label: string
  render: (bundle: SessionDetailBundle) => ReactNode
}

const COMPARISON_ROWS: ComparisonRow[] = [
  { label: 'Prediction', render: (b) => b.session.predictionText || '—' },
  { label: 'Likelihood before', render: (b) => percent(b.session.likelihoodBefore) },
  { label: 'Likelihood after', render: (b) => percent(b.session.likelihoodAfter) },
  { label: 'Start SUDS', render: (b) => suds(b.session.sudsStart) },
  { label: 'Peak SUDS', render: (b) => suds(b.session.sudsPeak) },
  { label: 'End SUDS', render: (b) => suds(b.session.sudsEnd) },
  { label: 'Duration', render: (b) => formatDurationLong(b.session.durationSeconds) },
  { label: 'Completion', render: (b) => <StatusPill status={b.session.status} /> },
  {
    label: 'Safety behaviours',
    render: (b) => b.safetyBehaviours.map((s) => s.description).join('; ') || '—'
  },
  { label: 'Learning', render: (b) => b.session.learningStatement || '—' }
]

export function CompareSessionsPage() {
  const { patientId } = useParams<{ patientId: string }>()
  const { data, isLoading, error, refetch } = useSessions({ patientId, page: 1, pageSize: 100 })
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [note, setNote] = useState('')

  const sessions = useMemo(() => data?.items ?? [], [data])

  const lockedExerciseId = useMemo(() => {
    if (selectedIds.length === 0) return null
    const first = sessions.find((s) => s.id === selectedIds[0])
    return first ? first.exerciseId : null
  }, [selectedIds, sessions])

  const groups = useMemo(() => {
    const map = new Map<string, { title: string; sessions: ExposureSession[] }>()
    for (const s of sessions) {
      const existing = map.get(s.exerciseId)
      if (existing) existing.sessions.push(s)
      else map.set(s.exerciseId, { title: s.exerciseTitle, sessions: [s] })
    }
    return Array.from(map.entries()).map(([exerciseId, value]) => ({ exerciseId, ...value }))
  }, [sessions])

  const compare = useCompareSessions({ sessionIds: selectedIds }, selectedIds.length >= 2)
  const bundles = useMemo(() => compare.data ?? [], [compare.data])

  const overlayData = useMemo(
    () =>
      bundles.map((b, i) => ({
        label: `#${i + 1}`,
        before: b.session.likelihoodBefore,
        after: b.session.likelihoodAfter
      })),
    [bundles]
  )

  const toggle = (session: ExposureSession) => {
    setSelectedIds((prev) => {
      if (prev.includes(session.id)) return prev.filter((id) => id !== session.id)
      if (prev.length >= MAX_COMPARE) return prev
      return [...prev, session.id]
    })
  }

  const isDisabled = (session: ExposureSession) => {
    if (selectedIds.includes(session.id)) return false
    if (lockedExerciseId && session.exerciseId !== lockedExerciseId) return true
    return selectedIds.length >= MAX_COMPARE
  }

  if (isLoading) return <LoadingSkeleton rows={6} />
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />

  if (sessions.length < 2) {
    return (
      <div>
        <PageHeader title="Compare sessions" />
        <EmptyState
          title="Not enough sessions to compare"
          description="At least two recorded sessions are needed for this patient before a comparison can be made."
          icon={<GitCompareArrows className="h-8 w-8" aria-hidden />}
        />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Compare sessions"
        subtitle="Select two to five attempts of the same exercise to review side by side."
      />

      <section className="qt-card mb-6 p-5" aria-label="Select sessions">
        <p className="mb-3 text-sm text-ink-secondary">
          Comparisons are limited to sessions of the same exercise. Selecting a session locks the exercise
          until you clear your selection.
        </p>
        <div className="space-y-4">
          {groups.map((group) => (
            <div key={group.exerciseId}>
              <h3 className="mb-2 text-sm font-semibold text-ink-heading">{group.title}</h3>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {group.sessions.map((session) => {
                  const checked = selectedIds.includes(session.id)
                  const disabled = isDisabled(session)
                  return (
                    <label
                      key={session.id}
                      className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
                        checked
                          ? 'border-brand-primary bg-brand-lavender-light'
                          : 'border-line bg-white'
                      } ${disabled ? 'opacity-50' : 'cursor-pointer'}`}
                    >
                      <input
                        type="checkbox"
                        className="mt-0.5 h-4 w-4 rounded border-line text-brand-primary focus:ring-brand-primary/30"
                        checked={checked}
                        disabled={disabled}
                        onChange={() => toggle(session)}
                      />
                      <span>
                        <span className="block font-medium text-ink-heading">{formatDate(session.startedAt)}</span>
                        <span className="mt-1 flex flex-wrap items-center gap-1">
                          <StatusPill status={session.status} />
                          {session.isSimulated && <SimulatedDataBadge />}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {selectedIds.length < 2 ? (
        <EmptyState
          title="Select at least two sessions"
          description="Choose two or more sessions above to see a side-by-side comparison."
          icon={<GitCompareArrows className="h-8 w-8" aria-hidden />}
        />
      ) : compare.isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : compare.error ? (
        <ErrorState error={compare.error} onRetry={() => compare.refetch()} />
      ) : (
        <div className="space-y-6">
          <section className="qt-card overflow-x-auto p-0" aria-label="Comparison table">
            <table className="w-full border-collapse">
              <thead className="border-b border-line bg-brand-lavender-light">
                <tr>
                  <th className="qt-th">Measure</th>
                  {bundles.map((b, i) => (
                    <th key={b.session.id} className="qt-th">
                      #{i + 1} · {formatDate(b.session.startedAt)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {COMPARISON_ROWS.map((rowDef) => (
                  <tr key={rowDef.label}>
                    <td className="qt-td font-medium text-ink-heading">{rowDef.label}</td>
                    {bundles.map((b) => (
                      <td key={b.session.id} className="qt-td align-top">
                        {rowDef.render(b)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="qt-card p-5" aria-label="Likelihood overlay">
            <h2 className="mb-3 text-base font-semibold text-ink-heading">Likelihood before and after</h2>
            <LikelihoodChart data={overlayData} />
            <p className="mt-3 text-xs text-ink-muted">
              Each point is one selected session, in the order shown above. Q-Thera presents these values
              descriptively and does not rank or score sessions.
            </p>
          </section>

          <section className="qt-card p-5" aria-label="Clinician comparison note">
            <label className="qt-label" htmlFor="comparison-note">
              Clinician comparison note
            </label>
            <textarea
              id="comparison-note"
              className="qt-input min-h-[120px]"
              placeholder="Notes to bring to the next appointment…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <p className="mt-2 text-xs text-ink-muted">
              Q-Thera does not generate automatic treatment recommendations.
            </p>
          </section>
        </div>
      )}
    </div>
  )
}

function percent(value: number | null): string {
  return value === null ? '—' : `${value}%`
}

function suds(value: number | null): string {
  return value === null ? '—' : `${value}/10`
}
