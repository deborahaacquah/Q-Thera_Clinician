import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Brain, ClipboardList, HeartPulse } from 'lucide-react'
import { useAddAnnotation, useSessionDetail } from '../../hooks/queries'
import { ErrorState, LoadingSkeleton } from '../../components/feedback/states'
import { PageHeader, SimulatedDataBadge } from '../../components/common/primitives'
import { summariseHeartRate } from '../../components/charts/timeline-transform'
import { useToast } from '../../components/common/toast'
import { useAuthStore } from '../../stores/auth-store'
import { labelFor } from '@shared/domain/enums'
import { formatDurationLong } from '@shared/utilities/format'

const DISCUSSION_PROMPTS = [
  'What did the patient learn?',
  'How did the actual outcome compare with the prediction?',
  'Did the patient remain engaged?',
  'Were safety behaviours used?',
  'What may need to be repeated or adapted?',
  'What should be discussed at the next appointment?',
  'Was the physiological information interpretable?',
  'Were there differences between self-report, behaviour and physiology?'
]

export function ThreeLayerReviewPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const { data, isLoading, error, refetch } = useSessionDetail(sessionId)
  const addAnnotation = useAddAnnotation()
  const { notify } = useToast()
  const can = useAuthStore((s) => s.can)
  const [interpretation, setInterpretation] = useState('')

  if (isLoading) return <LoadingSkeleton rows={6} />
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />
  if (!data) return <ErrorState error={new Error('Session not found.')} />

  const { session, reflection, safetyBehaviours, physiological } = data
  const hr = summariseHeartRate(physiological, session.baselineHeartRate)
  const signalInterruptions = physiological.filter((p) => p.signalQuality === 'limited').length

  const saveInterpretation = async () => {
    if (!interpretation.trim() || !sessionId) return
    await addAnnotation.mutateAsync({
      sessionId,
      content: `Interpretation for next appointment: ${interpretation.trim()}`,
      anchorElapsedSeconds: null,
      visibility: 'clinical_team_only'
    })
    setInterpretation('')
    notify('success', 'Interpretation saved')
  }

  return (
    <div>
      <PageHeader
        title="Three-Layer Review"
        subtitle={`${session.patientName} · ${session.exerciseTitle}`}
        actions={
          <Link to={`/sessions/${session.id}`} className="qt-btn-secondary">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Back to session
          </Link>
        }
      />
      {session.isSimulated && (
        <div className="mb-4">
          <SimulatedDataBadge />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Column
          icon={<Brain className="h-5 w-5" />}
          title="What the patient expected"
          tone="brand"
          rows={[
            ['Feared prediction', session.predictionText],
            ['Predicted likelihood', `${session.likelihoodBefore ?? '—'}%`],
            ['Starting SUDS', `${session.sudsStart ?? '—'}/10`],
            ['Expected consequence', 'Embarrassment / negative judgement'],
            ['Anticipated coping difficulty', 'High']
          ]}
        />
        <Column
          icon={<ClipboardList className="h-5 w-5" />}
          title="What the patient reported and did"
          tone="info"
          rows={[
            ['Completion', labelFor(session.status)],
            ['Duration', formatDurationLong(session.durationSeconds)],
            ['Marked events', String(session.markedEventCount)],
            ['Safety behaviours', safetyBehaviours.map((s) => s.description).join('; ') || '—'],
            ['Actual outcome', session.actualOutcome || reflection?.actualOutcome || '—'],
            ['Ending SUDS', `${session.sudsEnd ?? '—'}/10`],
            ['Likelihood after', `${session.likelihoodAfter ?? '—'}%`],
            ['Learning', session.learningStatement || '—']
          ]}
        />
        <Column
          icon={<HeartPulse className="h-5 w-5" />}
          title="What the body signal showed"
          tone="positive"
          rows={[
            ['Recorded baseline', hr.baseline !== null ? `${hr.baseline} bpm` : '—'],
            ['Peak heart rate', hr.peak !== null ? `${hr.peak} bpm` : '—'],
            ['Ending heart rate', hr.ending !== null ? `${hr.ending} bpm` : '—'],
            [
              'Change from baseline',
              hr.changeFromBaseline !== null ? `${hr.changeFromBaseline >= 0 ? '+' : ''}${hr.changeFromBaseline} bpm` : '—'
            ],
            ['Signal interruptions', String(signalInterruptions)],
            ['Signal quality', labelFor(session.dataQuality)],
            ['Recording conditions', physiological[0]?.recordingCondition || '—'],
            ['Data source', labelFor(session.dataSource)]
          ]}
          note="Heart rate remained elevated while the patient completed the agreed action."
        />
      </div>

      <div className="mt-6 rounded-lg bg-brand-lavender-light p-3 text-sm text-ink-secondary">
        Differences between these layers may provide useful context. Q-Thera does not automatically classify the
        session as successful or unsuccessful.
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="qt-card p-5">
          <h2 className="text-base font-semibold text-ink-heading">Discussion prompts</h2>
          <ul className="mt-3 space-y-2">
            {DISCUSSION_PROMPTS.map((p) => (
              <li key={p} className="flex items-start gap-2 text-sm text-ink">
                <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-brand-primary" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
        </section>
        <section className="qt-card p-5">
          <h2 className="text-base font-semibold text-ink-heading">Interpretation for the next appointment</h2>
          <p className="mt-1 text-sm text-ink-secondary">
            A clinician note saved with this session. Interpretation and treatment decisions remain with you.
          </p>
          <textarea
            className="qt-input mt-3 min-h-32"
            value={interpretation}
            onChange={(e) => setInterpretation(e.target.value)}
            placeholder="e.g. Patient tested the feared prediction and remained engaged despite elevated heart rate…"
            disabled={!can('add_notes')}
          />
          <button
            className="qt-btn-primary mt-3"
            onClick={saveInterpretation}
            disabled={!can('add_notes') || addAnnotation.isPending || !interpretation.trim()}
          >
            Save interpretation
          </button>
        </section>
      </div>
    </div>
  )
}

function Column({
  icon,
  title,
  tone,
  rows,
  note
}: {
  icon: React.ReactNode
  title: string
  tone: 'brand' | 'info' | 'positive'
  rows: Array<[string, string]>
  note?: string
}) {
  const toneClass = {
    brand: 'text-brand-primary',
    info: 'text-clinical-blue',
    positive: 'text-clinical-green'
  }[tone]
  return (
    <section className="qt-card flex flex-col p-5">
      <div className={`mb-3 flex items-center gap-2 ${toneClass}`}>
        {icon}
        <h2 className="text-sm font-semibold">{title}</h2>
      </div>
      <dl className="space-y-3">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs font-medium text-ink-muted">{label}</dt>
            <dd className="text-sm text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      {note && <p className="mt-4 rounded-lg bg-brand-lavender-light p-2 text-xs text-ink-secondary">{note}</p>}
    </section>
  )
}
