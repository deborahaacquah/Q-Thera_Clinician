import { Link, useParams } from 'react-router-dom'
import * as Tabs from '@radix-ui/react-tabs'
import { MessageSquare, ListTree, BarChart3, GitCompare, ClipboardPlus } from 'lucide-react'
import { useExercises, useNotes, usePatient, usePlan, useSessions } from '../../hooks/queries'
import { ErrorState, LoadingSkeleton, EmptyState } from '../../components/feedback/states'
import { PageHeader, PatientAvatar, StatusPill } from '../../components/common/primitives'
import { useAuthStore } from '../../stores/auth-store'
import { CLINICAL_SAFETY_BANNER } from '@shared/constants'
import { labelFor } from '@shared/domain/enums'
import { formatDate, formatDurationLong } from '@shared/utilities/format'

export function PatientProfilePage() {
  const { patientId } = useParams<{ patientId: string }>()
  const can = useAuthStore((s) => s.can)
  const { data: patient, isLoading, error, refetch } = usePatient(patientId)
  const { data: planData } = usePlan(patientId)
  const { data: exercises } = useExercises(patientId)
  const { data: sessions } = useSessions({ patientId, page: 1, pageSize: 20 })
  const { data: notes } = useNotes(patientId)

  if (isLoading) return <LoadingSkeleton rows={6} />
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />
  if (!patient) return <ErrorState error={new Error('Patient not found.')} />

  const activeExercise = exercises?.find((e) => e.status === 'active' || e.status === 'repeat')
  const sessionItems = sessions?.items ?? []
  const learningStatements = sessionItems.filter((s) => s.learningStatement).slice(0, 5)
  const discussionPoints = sessionItems.filter((s) => s.patientRequestedReview || s.noteToClinician).slice(0, 5)
  const wearableSessions = sessionItems.filter((s) => s.wearableMode !== 'not_used').length

  const tabClass =
    'px-4 py-2 text-sm font-medium text-ink-secondary data-[state=active]:border-b-2 data-[state=active]:border-brand-primary data-[state=active]:text-brand-primary'

  return (
    <div>
      <PageHeader
        title={patient.displayName}
        subtitle={patient.treatmentFocus}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/messages" className="qt-btn-secondary">
              <MessageSquare className="h-4 w-4" aria-hidden /> Message
            </Link>
            <Link to={`/patients/${patient.id}/exposure-plan`} className="qt-btn-secondary">
              <ListTree className="h-4 w-4" aria-hidden /> Exposure plan
            </Link>
            <Link to={`/patients/${patient.id}/analytics`} className="qt-btn-secondary">
              <BarChart3 className="h-4 w-4" aria-hidden /> Analytics
            </Link>
            <Link to={`/patients/${patient.id}/compare-sessions`} className="qt-btn-secondary">
              <GitCompare className="h-4 w-4" aria-hidden /> Compare
            </Link>
            {can('assign_exercises') && (
              <Link to={`/patients/${patient.id}/exercises/new`} className="qt-btn-primary">
                <ClipboardPlus className="h-4 w-4" aria-hidden /> Assign exercise
              </Link>
            )}
          </div>
        }
      />

      <div className="qt-card mb-6 flex flex-wrap items-center gap-6 p-5">
        <PatientAvatar initials={patient.initials} id={patient.id} size="lg" />
        <HeaderField label="Reference" value={patient.patientReference} />
        <HeaderField label="Pronouns" value={patient.pronouns || '—'} />
        <HeaderField label="Assigned clinician" value={patient.assignedClinicianName} />
        <HeaderField label="Connected since" value={formatDate(patient.connectedAt)} />
        <HeaderField label="Next appointment" value={formatDate(patient.nextAppointmentAt)} />
        <div>
          <p className="text-xs text-ink-muted">Consent</p>
          <StatusPill status={patient.consentStatus} />
        </div>
      </div>

      <Tabs.Root defaultValue="overview">
        <Tabs.List className="mb-4 flex border-b border-line" aria-label="Patient sections">
          <Tabs.Trigger value="overview" className={tabClass}>
            Overview
          </Tabs.Trigger>
          <Tabs.Trigger value="sessions" className={tabClass}>
            Sessions
          </Tabs.Trigger>
          <Tabs.Trigger value="notes" className={tabClass}>
            Notes
          </Tabs.Trigger>
          <Tabs.Trigger value="permissions" className={tabClass}>
            Permissions
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="overview" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="qt-card p-5">
              <h2 className="text-base font-semibold text-ink-heading">Current focus</h2>
              <dl className="mt-3 space-y-2 text-sm">
                <Field label="Agreed goal" value={planData?.plan?.agreedGoal ?? '—'} />
                <Field label="Active exercise" value={activeExercise?.title ?? 'No current assignment'} />
                <Field
                  label="Repetition target"
                  value={activeExercise ? String(activeExercise.repetitionTarget) : '—'}
                />
                <Field label="Due date" value={formatDate(activeExercise?.dueDate ?? null)} />
                <Field
                  label="Plan status"
                  value={planData?.plan ? labelFor(planData.plan.status) : '—'}
                />
              </dl>
            </section>

            <section className="qt-card p-5">
              <h2 className="text-base font-semibold text-ink-heading">Recent practice</h2>
              <ul className="mt-3 divide-y divide-line">
                {sessionItems.slice(0, 4).map((s) => (
                  <li key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                    <Link to={`/sessions/${s.id}`} className="font-medium text-ink-heading hover:underline">
                      {s.exerciseTitle}
                    </Link>
                    <span className="flex items-center gap-2 text-xs text-ink-muted">
                      {formatDate(s.startedAt)} · {formatDurationLong(s.durationSeconds)}
                      <StatusPill status={s.reviewStatus} />
                    </span>
                  </li>
                ))}
                {sessionItems.length === 0 && <li className="py-3 text-sm text-ink-muted">No sessions yet.</li>}
              </ul>
            </section>

            <section className="qt-card p-5">
              <h2 className="text-base font-semibold text-ink-heading">Recent learning statements</h2>
              <ul className="mt-3 space-y-2">
                {learningStatements.map((s) => (
                  <li key={s.id} className="rounded-lg bg-brand-lavender-light p-3 text-sm italic text-ink">
                    “{s.learningStatement}”
                  </li>
                ))}
                {learningStatements.length === 0 && (
                  <li className="text-sm text-ink-muted">No learning statements recorded yet.</li>
                )}
              </ul>
            </section>

            <section className="qt-card p-5">
              <h2 className="text-base font-semibold text-ink-heading">Patient discussion points</h2>
              <ul className="mt-3 space-y-2">
                {discussionPoints.map((s) => (
                  <li key={s.id} className="rounded-lg bg-clinical-blue/8 p-3 text-sm text-ink">
                    {s.noteToClinician || 'Patient requested discussion.'}
                  </li>
                ))}
                {discussionPoints.length === 0 && (
                  <li className="text-sm text-ink-muted">No discussion points flagged.</li>
                )}
              </ul>
            </section>

            <section className="qt-card p-5">
              <h2 className="text-base font-semibold text-ink-heading">Wearable & data context</h2>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-ink-muted">Q-Thera Band</dt>
                  <dd>
                    <StatusPill status={patient.wearableStatus} />
                  </dd>
                </div>
                <Field label="Sessions with wearable data" value={String(wearableSessions)} />
                <Field label="Last activity" value={formatDate(patient.lastActivityAt)} />
              </dl>
            </section>

            <section className="qt-card p-5">
              <h2 className="text-base font-semibold text-ink-heading">Consent & permissions</h2>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-ink-muted">Session-data consent</dt>
                  <dd>
                    <StatusPill status={patient.consentStatus} />
                  </dd>
                </div>
                <Field label="Messaging" value={patient.consentStatus === 'withdrawn' ? 'Restricted' : 'Enabled'} />
              </dl>
            </section>
          </div>
        </Tabs.Content>

        <Tabs.Content value="sessions">
          <div className="qt-card divide-y divide-line">
            {sessionItems.map((s) => (
              <Link
                key={s.id}
                to={`/sessions/${s.id}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-brand-lavender-light"
              >
                <span className="text-sm font-medium text-ink-heading">{s.exerciseTitle}</span>
                <span className="flex items-center gap-2 text-xs text-ink-muted">
                  {formatDate(s.startedAt)}
                  <StatusPill status={s.status} />
                  <StatusPill status={s.reviewStatus} />
                </span>
              </Link>
            ))}
            {sessionItems.length === 0 && (
              <div className="p-4">
                <EmptyState title="No sessions" description="This patient has no recorded sessions yet." />
              </div>
            )}
          </div>
        </Tabs.Content>

        <Tabs.Content value="notes">
          <div className="space-y-2">
            {(notes ?? []).map((n) => (
              <div key={n.id} className="qt-card p-4">
                <p className="text-sm text-ink">{n.content}</p>
                <p className="mt-2 flex items-center gap-2 text-xs text-ink-muted">
                  {n.authorName} · {formatDate(n.createdAt)} <StatusPill status={n.visibility} />
                </p>
              </div>
            ))}
            {(notes ?? []).length === 0 && <EmptyState title="No notes" description="No clinician notes yet." />}
          </div>
        </Tabs.Content>

        <Tabs.Content value="permissions">
          <div className="qt-card p-5 text-sm">
            <p className="text-ink">
              Consent status: <StatusPill status={patient.consentStatus} />
            </p>
            <p className="mt-3 text-ink-secondary">
              Data handling in this prototype is designed with privacy-conscious access patterns suitable for
              further organisational and regulatory review. It does not claim regulatory compliance.
            </p>
          </div>
        </Tabs.Content>
      </Tabs.Root>

      <div className="mt-6 rounded-lg bg-brand-lavender-light p-3 text-sm text-ink-secondary">
        {CLINICAL_SAFETY_BANNER}
      </div>
    </div>
  )
}

function HeaderField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="text-sm font-medium text-ink-heading">{value}</p>
    </div>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="text-right text-ink">{value}</dd>
    </div>
  )
}
