import { useParams } from 'react-router-dom'
import {
  Activity,
  CheckCircle2,
  ClipboardList,
  Clock,
  Repeat,
  StopCircle,
  Watch,
  MessageSquare,
  BookOpen
} from 'lucide-react'
import { usePatient, usePatientAnalytics } from '../../hooks/queries'
import { ErrorState, LoadingSkeleton, EmptyState } from '../../components/feedback/states'
import { MetricCard, PageHeader, StatusPill } from '../../components/common/primitives'
import { LikelihoodChart, SudsTrendChart, DurationChart } from '../../components/charts/simple-charts'
import { formatDurationLong } from '@shared/utilities/format'

const DESCRIPTIVE_NOTE = 'SUDS changes are descriptive and do not independently determine progress.'

export function PatientAnalyticsPage() {
  const { patientId } = useParams<{ patientId: string }>()
  const patientQuery = usePatient(patientId)
  const { data, isLoading, error, refetch } = usePatientAnalytics(patientId)

  const patientName = patientQuery.data?.displayName ?? 'Patient'

  return (
    <div>
      <PageHeader
        title={patientName}
        subtitle="Patient-specific descriptive analytics. These observations do not rank patients or produce a universal progress score."
      />
      {isLoading && <LoadingSkeleton rows={6} />}
      {error && <ErrorState error={error} onRetry={() => refetch()} />}
      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <MetricCard
              label="Exercises assigned"
              value={data.exercisesAssigned}
              icon={<ClipboardList className="h-5 w-5" />}
            />
            <MetricCard
              label="Exercises completed"
              value={data.exercisesCompleted}
              icon={<CheckCircle2 className="h-5 w-5" />}
            />
            <MetricCard
              label="Repeated attempts"
              value={data.repeatedAttempts}
              icon={<Repeat className="h-5 w-5" />}
            />
            <MetricCard
              label="Total time engaged"
              value={formatDurationLong(data.totalTimeEngagedSeconds)}
              icon={<Clock className="h-5 w-5" />}
            />
            <MetricCard
              label="Reflections completed"
              value={data.reflectionsCompleted}
              icon={<BookOpen className="h-5 w-5" />}
            />
            <MetricCard
              label="Sessions ended early"
              value={data.sessionsEndedEarly}
              icon={<StopCircle className="h-5 w-5" />}
            />
            <MetricCard
              label="Patient-requested reviews"
              value={data.patientRequestedReviews}
              icon={<MessageSquare className="h-5 w-5" />}
            />
            <MetricCard
              label="Sessions with wearable data"
              value={data.sessionsWithWearableData}
              icon={<Watch className="h-5 w-5" />}
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <section className="qt-card p-5">
              <h2 className="text-base font-semibold text-ink-heading">Predicted likelihood before &amp; after</h2>
              <p className="mb-3 text-xs text-ink-muted">
                Patient-rated likelihood of the feared outcome, per session. Units: percent (0–100%).
              </p>
              <LikelihoodChart data={data.likelihoodTrend} />
            </section>

            <section className="qt-card p-5">
              <h2 className="text-base font-semibold text-ink-heading">SUDS before, peak &amp; end</h2>
              <p className="mb-3 text-xs text-ink-muted">
                Subjective units of distress across each session. Units: SUDS scale (0–10). {DESCRIPTIVE_NOTE}
              </p>
              <SudsTrendChart data={data.sudsTrend} />
            </section>

            <section className="qt-card p-5 xl:col-span-2">
              <h2 className="text-base font-semibold text-ink-heading">Time engaged</h2>
              <p className="mb-3 text-xs text-ink-muted">
                Time actively engaged in each exposure session. Units: minutes.
              </p>
              <DurationChart data={data.durationTrend} />
            </section>
          </div>

          <section className="qt-card p-5">
            <h2 className="text-base font-semibold text-ink-heading">Descriptive patterns</h2>
            <p className="mt-1 text-xs text-ink-muted">{DESCRIPTIVE_NOTE}</p>
            {data.descriptivePatterns.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No descriptive patterns yet"
                  description="Observations appear here as more sessions are recorded for this patient."
                />
              </div>
            ) : (
              <ul className="mt-4 space-y-3">
                {data.descriptivePatterns.map((pattern, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <StatusPill tone="brand" label="Descriptive pattern" icon={<Activity className="h-3.5 w-3.5" aria-hidden />} />
                    <span className="text-sm text-ink">{pattern}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
