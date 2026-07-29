import { useState } from 'react'
import { Link } from 'react-router-dom'
import * as Tabs from '@radix-ui/react-tabs'
import { CheckCircle2, ExternalLink } from 'lucide-react'
import type { ColumnDef } from '@tanstack/react-table'
import { useMarkReviewed, useReviewQueue } from '../../hooks/queries'
import { DataTable, TableToolbar } from '../../components/tables/data-table'
import { PageHeader, PatientAvatar, StatusPill } from '../../components/common/primitives'
import { useToast } from '../../components/common/toast'
import { useAuthStore } from '../../stores/auth-store'
import type { ReviewQueueItem } from '@shared/ipc/api'
import type { ReviewQueueFilters } from '@shared/validation/schemas'
import { labelFor } from '@shared/domain/enums'
import { formatDate } from '@shared/utilities/format'

type QueueTab = ReviewQueueFilters['tab']

const TABS: Array<{ value: QueueTab; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'sessions', label: 'Sessions' },
  { value: 'reflections', label: 'Reflections' },
  { value: 'messages', label: 'Messages' },
  { value: 'data_quality', label: 'Data quality' },
  { value: 'consent', label: 'Consent' }
]

const ITEM_TYPE_LABELS: Record<ReviewQueueItem['itemType'], string> = {
  session: 'Session',
  reflection: 'Reflection',
  message: 'Message',
  data_quality: 'Data quality',
  consent: 'Consent'
}

export function ReviewQueuePage() {
  const { notify } = useToast()
  const canReview = useAuthStore((s) => s.can('review_sessions'))
  const markReviewed = useMarkReviewed()
  const [tab, setTab] = useState<QueueTab>('all')
  const [requestedOnly, setRequestedOnly] = useState(false)

  const { data, isLoading, error, refetch } = useReviewQueue({
    tab,
    patientRequestedReview: requestedOnly ? true : undefined
  })

  const markItemReviewed = async (sessionId: string) => {
    try {
      await markReviewed.mutateAsync(sessionId)
      notify('success', 'Marked reviewed', 'This item was moved out of the queue.')
    } catch (e) {
      notify('error', 'Could not mark reviewed', (e as Error).message)
    }
  }

  const columns: ColumnDef<ReviewQueueItem>[] = [
    {
      id: 'patient',
      header: 'Patient',
      cell: ({ row }) => (
        <span className="flex items-center gap-2">
          <PatientAvatar initials={row.original.patientInitials} id={row.original.patientId} size="sm" />
          <span className="font-medium text-ink-heading">{row.original.patientName}</span>
        </span>
      )
    },
    {
      id: 'itemType',
      header: 'Item type',
      cell: ({ row }) => ITEM_TYPE_LABELS[row.original.itemType]
    },
    { accessorKey: 'exerciseTitle', header: 'Exercise' },
    { id: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
    {
      id: 'sessionStatus',
      header: 'Session status',
      cell: ({ row }) =>
        row.original.sessionStatus ? <StatusPill status={row.original.sessionStatus} /> : <span className="text-ink-muted">—</span>
    },
    {
      id: 'patientNote',
      header: 'Patient note',
      cell: ({ row }) => (
        <span className="block max-w-xs truncate text-ink-secondary" title={row.original.patientNote}>
          {row.original.patientNote || '—'}
        </span>
      )
    },
    {
      id: 'reflection',
      header: 'Reflection',
      cell: ({ row }) => <StatusPill status={row.original.reflectionStatus} />
    },
    {
      id: 'dataSource',
      header: 'Data source',
      cell: ({ row }) => labelFor(row.original.dataSource)
    },
    {
      id: 'dataQuality',
      header: 'Data quality',
      cell: ({ row }) => <span className="text-ink-secondary">{labelFor(row.original.dataQuality)}</span>
    },
    {
      id: 'assignedClinician',
      header: 'Assigned clinician',
      cell: ({ row }) => row.original.assignedClinician || '—'
    },
    {
      id: 'reviewStatus',
      header: 'Review status',
      cell: ({ row }) => <StatusPill status={row.original.reviewStatus} />
    },
    {
      id: 'reasons',
      header: 'Reasons',
      cell: ({ row }) =>
        row.original.reasons.length > 0 ? (
          <span className="flex flex-wrap gap-1">
            {row.original.reasons.map((reason, i) => (
              <span key={i} className="qt-pill bg-brand-lavender-light text-ink-secondary">
                {labelFor(reason)}
              </span>
            ))}
          </span>
        ) : (
          <span className="text-ink-muted">—</span>
        )
    },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) => {
        const sessionId = row.original.sessionId
        return (
          <span className="flex items-center gap-2">
            {sessionId && (
              <Link to={`/sessions/${sessionId}`} className="qt-btn-ghost px-2 py-1 text-xs">
                <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Open
              </Link>
            )}
            {canReview && sessionId && row.original.reviewStatus !== 'reviewed' && (
              <button
                className="qt-btn-secondary px-2 py-1 text-xs"
                onClick={() => markItemReviewed(sessionId)}
                disabled={markReviewed.isPending}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Mark reviewed
              </button>
            )}
          </span>
        )
      }
    }
  ]

  return (
    <div>
      <PageHeader title="Review Queue" subtitle="Items awaiting clinical review, grouped by type." />

      <Tabs.Root value={tab} onValueChange={(v) => setTab(v as QueueTab)}>
        <Tabs.List className="mb-4 flex flex-wrap gap-1 border-b border-line" aria-label="Review queue categories">
          {TABS.map((t) => (
            <Tabs.Trigger
              key={t.value}
              value={t.value}
              className="rounded-t-lg px-3 py-2 text-sm font-medium text-ink-secondary data-[state=active]:border-b-2 data-[state=active]:border-brand-primary data-[state=active]:text-brand-primary"
            >
              {t.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <TableToolbar>
          <label className="flex items-center gap-2 text-sm text-ink-secondary">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-line text-brand-primary focus:ring-brand-primary/30"
              checked={requestedOnly}
              onChange={(e) => setRequestedOnly(e.target.checked)}
            />
            Patient requested review only
          </label>
        </TableToolbar>

        <DataTable<ReviewQueueItem>
          columns={columns}
          data={data ?? []}
          isLoading={isLoading}
          error={error}
          onRetry={() => refetch()}
          emptyTitle="Nothing awaiting review"
          emptyDescription="This queue is clear for the selected category."
          caption="Review queue"
          getRowId={(row) => row.id}
        />
      </Tabs.Root>
    </div>
  )
}
