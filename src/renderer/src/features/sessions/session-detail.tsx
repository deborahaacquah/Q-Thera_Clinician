import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CheckCircle2, Layers, MessageSquarePlus, Clock, Activity } from 'lucide-react'
import { useAddAnnotation, useMarkReviewed, useSessionDetail } from '../../hooks/queries'
import { ErrorState, LoadingSkeleton } from '../../components/feedback/states'
import { PageHeader, StatusPill, MetricCard, SimulatedDataBadge } from '../../components/common/primitives'
import { SessionTimelineChart } from '../../components/charts/session-timeline-chart'
import { useToast } from '../../components/common/toast'
import { useAuthStore } from '../../stores/auth-store'
import { labelFor } from '@shared/domain/enums'
import { formatClock, formatDurationLong, formatDateTime } from '@shared/utilities/format'

export function SessionDetailPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const { data, isLoading, error, refetch } = useSessionDetail(sessionId)
  const markReviewed = useMarkReviewed()
  const addAnnotation = useAddAnnotation()
  const { notify } = useToast()
  const can = useAuthStore((s) => s.can)
  const [note, setNote] = useState('')
  const [anchor, setAnchor] = useState('')

  if (isLoading) return <LoadingSkeleton rows={6} />
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />
  if (!data) return <ErrorState error={new Error('Session not found.')} />

  const { session, exercise, events, suds, physiological, reflection, safetyBehaviours, notes, phaseBands } = data

  const submitNote = async () => {
    if (!note.trim() || !sessionId) return
    try {
      await addAnnotation.mutateAsync({
        sessionId,
        content: note.trim(),
        anchorElapsedSeconds: anchor ? Number(anchor) : null,
        visibility: 'clinical_team_only'
      })
      setNote('')
      setAnchor('')
      notify('success', 'Note added', 'Your time-stamped note was saved.')
    } catch (e) {
      notify('error', 'Could not add note', (e as Error).message)
    }
  }

  return (
    <div>
      <PageHeader
        title={session.exerciseTitle}
        subtitle={`${session.patientName} · ${labelFor(session.exposureType)} · ${formatDateTime(session.startedAt)}`}
        actions={
          <div className="flex items-center gap-2">
            <Link to={`/sessions/${session.id}/three-layer-review`} className="qt-btn-secondary">
              <Layers className="h-4 w-4" aria-hidden /> Three-Layer Review
            </Link>
            {can('review_sessions') && session.reviewStatus !== 'reviewed' && (
              <button
                className="qt-btn-primary"
                onClick={async () => {
                  await markReviewed.mutateAsync(session.id)
                  notify('success', 'Session marked reviewed')
                }}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden /> Mark reviewed
              </button>
            )}
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <StatusPill status={session.reviewStatus} />
        <StatusPill status={session.status} />
        {session.patientRequestedReview && <StatusPill tone="attention" label="Patient requested discussion" />}
        {session.isSimulated && <SimulatedDataBadge />}
      </div>

      {/* Summary cards — the 6→4 change is presented descriptively, never as success. */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <MetricCard label="Duration" value={formatDurationLong(session.durationSeconds)} icon={<Clock className="h-5 w-5" />} />
        <MetricCard label="SUDS (start)" value={`${session.sudsStart ?? '—'}/10`} />
        <MetricCard label="Peak SUDS" value={`${session.sudsPeak ?? '—'}/10`} sublabel="Patient-reported" />
        <MetricCard label="SUDS (end)" value={`${session.sudsEnd ?? '—'}/10`} />
        <MetricCard label="Likelihood" value={`${session.likelihoodBefore ?? '—'}→${session.likelihoodAfter ?? '—'}%`} sublabel="before → after" />
        <MetricCard label="Marked events" value={session.markedEventCount} icon={<Activity className="h-5 w-5" />} />
        <MetricCard label="Data quality" value={labelFor(session.dataQuality)} sublabel={labelFor(session.dataSource)} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="qt-card p-5 lg:col-span-2" aria-label="Session timeline">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink-heading">SUDS, heart rate & events over time</h2>
          </div>
          <SessionTimelineChart
            durationSeconds={session.durationSeconds}
            suds={suds}
            physiological={physiological}
            events={events}
            phaseBands={phaseBands}
            baselineHeartRate={session.baselineHeartRate}
          />
          <p className="mt-3 text-xs text-ink-muted">
            Physiological patterns are contextual. Q-Thera does not classify this session as successful or
            unsuccessful, and does not interpret elevated heart rate as anxiety.
          </p>
        </section>

        <aside className="space-y-4">
          <div className="qt-card p-4">
            <h3 className="text-sm font-semibold text-ink-heading">Prediction & outcome</h3>
            <dl className="mt-2 space-y-2 text-sm">
              <Field label="Feared prediction" value={session.predictionText} />
              <Field label="Actual outcome" value={session.actualOutcome || reflection?.actualOutcome || '—'} />
              <Field
                label="Likelihood (before → after)"
                value={`${session.likelihoodBefore ?? '—'}% → ${session.likelihoodAfter ?? '—'}%`}
              />
            </dl>
          </div>

          <div className="qt-card p-4">
            <h3 className="text-sm font-semibold text-ink-heading">Learning & reflection</h3>
            <dl className="mt-2 space-y-2 text-sm">
              <Field label="Learning statement" value={session.learningStatement || '—'} />
              <Field label="Safety behaviours" value={safetyBehaviours.map((s) => s.description).join('; ') || '—'} />
              <Field label="Patient note to clinician" value={reflection?.noteToClinician || session.noteToClinician || '—'} />
              <Field label="Completion reason" value={session.completionReason ? labelFor(session.completionReason) : '—'} />
            </dl>
          </div>

          <div className="qt-card p-4">
            <h3 className="text-sm font-semibold text-ink-heading">Clinician notes</h3>
            {notes.length === 0 && <p className="mt-2 text-sm text-ink-muted">No notes yet.</p>}
            <ul className="mt-2 space-y-2">
              {notes.map((n) => (
                <li key={n.id} className="rounded-lg bg-brand-lavender-light p-2 text-sm">
                  {n.anchorElapsedSeconds !== null && (
                    <span className="tabular mr-1 font-semibold text-brand-primary">
                      {formatClock(n.anchorElapsedSeconds)}
                    </span>
                  )}
                  {n.content}
                  <div className="mt-1 text-xs text-ink-muted">
                    {n.authorName} · <StatusPill status={n.visibility} />
                  </div>
                </li>
              ))}
            </ul>
            {can('add_notes') && (
              <div className="mt-3 space-y-2">
                <label className="qt-label" htmlFor="note">
                  Add a time-stamped note
                </label>
                <div className="flex gap-2">
                  <input
                    className="qt-input w-24 tabular"
                    placeholder="sec"
                    inputMode="numeric"
                    value={anchor}
                    onChange={(e) => setAnchor(e.target.value.replace(/\D/g, ''))}
                    aria-label="Anchor time in seconds"
                  />
                  <input
                    id="note"
                    className="qt-input"
                    placeholder="Interpretation for the next appointment…"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>
                <button className="qt-btn-primary w-full" onClick={submitNote} disabled={addAnnotation.isPending}>
                  <MessageSquarePlus className="h-4 w-4" aria-hidden /> Add note
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>

      {exercise && (
        <p className="mt-6 rounded-lg bg-brand-lavender-light p-3 text-xs text-ink-secondary">
          Agreed boundaries: {exercise.approvedBoundaries || '—'} · Stopping guidance:{' '}
          {exercise.stoppingGuidance || '—'}
        </p>
      )}
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-ink-muted">{label}</dt>
      <dd className="text-ink">{value}</dd>
    </div>
  )
}
