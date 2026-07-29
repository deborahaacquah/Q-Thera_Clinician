import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { ChevronDown, ChevronUp, Plus, Pause, Save } from 'lucide-react'
import { usePlan, useUpdateHierarchy } from '../../hooks/queries'
import { ErrorState, LoadingSkeleton, EmptyState } from '../../components/feedback/states'
import { PageHeader, StatusPill } from '../../components/common/primitives'
import { ConfirmationDialog } from '../../components/common/modal'
import { useToast } from '../../components/common/toast'
import { useAuthStore } from '../../stores/auth-store'
import { api, unwrap } from '../../services/client'
import { labelFor } from '@shared/domain/enums'
import { formatDate } from '@shared/utilities/format'
import type { ExposureExercise } from '@shared/domain/models'

export function ExposurePlanPage() {
  const { patientId } = useParams<{ patientId: string }>()
  const can = useAuthStore((s) => s.can)
  const qc = useQueryClient()
  const { notify } = useToast()
  const { data, isLoading, error, refetch } = usePlan(patientId)
  const updateHierarchy = useUpdateHierarchy()
  const [items, setItems] = useState<ExposureExercise[]>([])
  const [dirty, setDirty] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  useEffect(() => {
    if (data?.exercises) setItems([...data.exercises].sort((a, b) => a.hierarchyPosition - b.hierarchyPosition))
  }, [data])

  if (isLoading) return <LoadingSkeleton rows={6} />
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />
  const plan = data?.plan

  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir
    if (target < 0 || target >= items.length) return
    const next = [...items]
    ;[next[index], next[target]] = [next[target], next[index]]
    setItems(next)
    setDirty(true)
  }

  const saveOrder = async () => {
    if (!plan) return
    try {
      await updateHierarchy.mutateAsync({
        planId: plan.id,
        order: items.map((e, i) => ({ exerciseId: e.id, position: i + 1 })),
        confirmed: true
      })
      setDirty(false)
      notify('success', 'Hierarchy saved', 'Order updated after clinician confirmation.')
    } catch (e) {
      notify('error', 'Could not save order', (e as Error).message)
    }
  }

  const pause = async (exerciseId: string) => {
    try {
      await unwrap(api().exercises.pause({ exerciseId }))
      qc.invalidateQueries({ queryKey: ['plan', patientId] })
      notify('success', 'Exercise paused')
    } catch (e) {
      notify('error', 'Could not pause exercise', (e as Error).message)
    }
  }

  return (
    <div>
      <PageHeader
        title="Exposure plan & hierarchy"
        subtitle={plan?.treatmentFocus}
        actions={
          <div className="flex items-center gap-2">
            {can('assign_exercises') && (
              <Link to={`/patients/${patientId}/exercises/new`} className="qt-btn-secondary">
                <Plus className="h-4 w-4" aria-hidden /> Add exercise
              </Link>
            )}
            {can('assign_exercises') && dirty && (
              <button className="qt-btn-primary" onClick={() => setConfirmOpen(true)}>
                <Save className="h-4 w-4" aria-hidden /> Save order
              </button>
            )}
          </div>
        }
      />

      <div className="mb-4 rounded-lg bg-brand-lavender-light p-3 text-sm text-ink-secondary">
        Changes become visible to the patient after clinician confirmation.
      </div>

      {!plan ? (
        <EmptyState
          title="No exposure plan"
          description="This patient does not have an active exposure plan yet."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <ol className="space-y-3 lg:col-span-2">
            {items.map((ex, i) => (
              <li key={ex.id} className="qt-card flex items-start gap-4 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-primary text-sm font-semibold text-white">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-ink-heading">{ex.title}</h3>
                    <StatusPill status={ex.status} />
                    <StatusPill tone="info" label={labelFor(ex.exposureType)} />
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    Difficulty {ex.estimatedDifficulty}/10 · Attempts {ex.attemptsCompleted} · Last{' '}
                    {formatDate(ex.lastAttemptAt)}
                  </p>
                </div>
                {can('assign_exercises') && (
                  <div className="flex flex-col items-center gap-1">
                    <button
                      className="qt-btn-ghost p-1"
                      onClick={() => move(i, -1)}
                      disabled={i === 0}
                      aria-label="Move up"
                    >
                      <ChevronUp className="h-4 w-4" aria-hidden />
                    </button>
                    <button
                      className="qt-btn-ghost p-1"
                      onClick={() => move(i, 1)}
                      disabled={i === items.length - 1}
                      aria-label="Move down"
                    >
                      <ChevronDown className="h-4 w-4" aria-hidden />
                    </button>
                    {ex.status !== 'paused' && (
                      <button className="qt-btn-ghost p-1" onClick={() => pause(ex.id)} aria-label="Pause exercise">
                        <Pause className="h-4 w-4" aria-hidden />
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ol>

          <aside className="qt-card h-fit p-5">
            <h2 className="text-base font-semibold text-ink-heading">Plan summary</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div>
                <dt className="text-xs text-ink-muted">Treatment focus</dt>
                <dd className="text-ink">{plan.treatmentFocus}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Agreed goal</dt>
                <dd className="text-ink">{plan.agreedGoal}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-xs text-ink-muted">Status</dt>
                <dd>
                  <StatusPill status={plan.status} />
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Review date</dt>
                <dd className="text-ink">{formatDate(plan.reviewDate)}</dd>
              </div>
            </dl>
          </aside>
        </div>
      )}

      <ConfirmationDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm hierarchy change"
        message="Changes become visible to the patient after confirmation. Save the new order?"
        confirmLabel="Save order"
        onConfirm={saveOrder}
      />
    </div>
  )
}
