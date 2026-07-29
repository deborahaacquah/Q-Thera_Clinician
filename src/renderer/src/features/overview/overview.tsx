import { Link } from 'react-router-dom'
import { Users, ClipboardCheck, CalendarClock, MessageSquare, ListChecks } from 'lucide-react'
import { useOverview } from '../../hooks/queries'
import { ErrorState, LoadingSkeleton } from '../../components/feedback/states'
import { MetricCard, PageHeader, PatientAvatar } from '../../components/common/primitives'
import { formatDate, formatDurationLong, relativeTime } from '@shared/utilities/format'

export function OverviewPage() {
  const { data, isLoading, error, refetch } = useOverview()

  return (
    <div>
      <PageHeader
        title="Overview"
        subtitle="Review patient activity, pending sessions and upcoming clinical work."
      />
      {isLoading && <LoadingSkeleton rows={5} />}
      {error && <ErrorState error={error} onRetry={() => refetch()} />}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <MetricCard label="Active patients" value={data.activePatients} icon={<Users className="h-5 w-5" />} />
            <MetricCard
              label="Sessions completed (7d)"
              value={data.sessionsCompletedThisWeek}
              icon={<ListChecks className="h-5 w-5" />}
            />
            <MetricCard
              label="Sessions awaiting review"
              value={data.sessionsAwaitingReview}
              icon={<ClipboardCheck className="h-5 w-5" />}
            />
            <MetricCard
              label="Reflections awaiting response"
              value={data.reflectionsAwaitingResponse}
              icon={<MessageSquare className="h-5 w-5" />}
            />
            <MetricCard
              label="Exercises due this week"
              value={data.exercisesDueThisWeek}
              icon={<CalendarClock className="h-5 w-5" />}
            />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <section className="qt-card p-5 lg:col-span-2">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-semibold text-ink-heading">Recent patient activity</h2>
                <Link to="/review-queue" className="text-sm font-medium text-brand-primary hover:underline">
                  Review queue →
                </Link>
              </div>
              <ul className="divide-y divide-line">
                {data.recentActivity.map((a) => (
                  <li key={a.id} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="text-ink">{a.text}</span>
                    <span className="text-xs text-ink-muted">{relativeTime(a.at)}</span>
                  </li>
                ))}
                {data.recentActivity.length === 0 && (
                  <li className="py-3 text-sm text-ink-muted">No recent activity.</li>
                )}
              </ul>
            </section>

            <section className="qt-card p-5">
              <h2 className="text-base font-semibold text-ink-heading">Attention needed</h2>
              <ul className="mt-3 space-y-2">
                {data.attentionItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start gap-2 rounded-lg bg-clinical-amber/8 p-2.5 text-sm text-ink"
                  >
                    <span className="mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full bg-clinical-amber" aria-hidden />
                    {item.text}
                  </li>
                ))}
                {data.attentionItems.length === 0 && (
                  <li className="text-sm text-ink-muted">Nothing needs attention right now.</li>
                )}
              </ul>
            </section>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="qt-card p-5">
              <h2 className="text-base font-semibold text-ink-heading">Practice overview</h2>
              <p className="mb-3 text-xs text-ink-muted">Descriptive activity metrics — not a progress score.</p>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <Stat label="Assigned exercises" value={data.practiceOverview.assignedExercises} />
                <Stat label="Completed exercises" value={data.practiceOverview.completedExercises} />
                <Stat label="Repeated attempts" value={data.practiceOverview.repeatedAttempts} />
                <Stat label="Reflection completion" value={`${data.practiceOverview.reflectionCompletionRate}%`} />
                <Stat
                  label="Total time engaged"
                  value={formatDurationLong(data.practiceOverview.totalTimeEngagedSeconds)}
                />
                <Stat label="Sessions ended early" value={data.practiceOverview.sessionsEndedEarly} />
              </dl>
            </section>

            <section className="qt-card p-5">
              <h2 className="text-base font-semibold text-ink-heading">Upcoming appointments</h2>
              <ul className="mt-3 divide-y divide-line">
                {data.upcomingAppointments.map((appt) => (
                  <li key={appt.patientId} className="flex items-center gap-3 py-2.5">
                    <PatientAvatar initials={appt.initials} id={appt.patientId} size="sm" />
                    <div className="min-w-0 flex-1">
                      <Link to={`/patients/${appt.patientId}`} className="text-sm font-medium text-ink-heading hover:underline">
                        {appt.patientName}
                      </Link>
                      <p className="text-xs text-ink-muted">{formatDate(appt.at)}</p>
                    </div>
                    {appt.sessionsAwaitingReview > 0 && (
                      <span className="qt-pill bg-brand-lavender text-brand-primary">
                        {appt.sessionsAwaitingReview} to review
                      </span>
                    )}
                  </li>
                ))}
                {data.upcomingAppointments.length === 0 && (
                  <li className="py-3 text-sm text-ink-muted">No upcoming appointments.</li>
                )}
              </ul>
            </section>
          </div>
        </>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-brand-lavender-light p-3">
      <dt className="text-xs text-ink-muted">{label}</dt>
      <dd className="tabular text-lg font-semibold text-ink-heading">{value}</dd>
    </div>
  )
}
