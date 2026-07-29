import { useMemo, useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import type { ColumnDef } from '@tanstack/react-table'
import { useSessions } from '../../hooks/queries'
import { DataTable, TableToolbar } from '../../components/tables/data-table'
import { PageHeader, StatusPill } from '../../components/common/primitives'
import type { ExposureSession } from '@shared/domain/models'
import type { SessionFilters } from '@shared/validation/schemas'
import { formatDate, formatDuration } from '@shared/utilities/format'
import {
  EXPOSURE_TYPES,
  REVIEW_STATUSES,
  SESSION_STATUSES,
  labelFor,
  type ExposureType,
  type ReviewStatus,
  type SessionStatus
} from '@shared/domain/enums'

const PAGE_SIZE = 12
const INITIAL_FILTERS: SessionFilters = { page: 1, pageSize: PAGE_SIZE }

const SELECT_CLASS =
  'rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/30'

export function SessionsListPage() {
  const navigate = useNavigate()
  const [filters, setFilters] = useState<SessionFilters>(INITIAL_FILTERS)
  const { data, isLoading, error, refetch } = useSessions(filters)

  const update = <K extends keyof SessionFilters>(key: K, value: SessionFilters[K]) =>
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }))

  const onSearch = (e: ChangeEvent<HTMLInputElement>) =>
    update('search', e.target.value ? e.target.value : undefined)

  const columns = useMemo<ColumnDef<ExposureSession>[]>(
    () => [
      { accessorKey: 'patientName', header: 'Patient' },
      { accessorKey: 'exerciseTitle', header: 'Exercise' },
      {
        accessorKey: 'startedAt',
        header: 'Date',
        cell: ({ row }) => formatDate(row.original.startedAt)
      },
      {
        accessorKey: 'durationSeconds',
        header: 'Duration',
        cell: ({ row }) => formatDuration(row.original.durationSeconds)
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusPill status={row.original.status} />
      },
      {
        id: 'suds',
        header: 'SUDS (start / peak / end)',
        cell: ({ row }) => {
          const s = row.original
          return (
            <span className="tabular">
              {`${s.sudsStart ?? '—'}/${s.sudsPeak ?? '—'}/${s.sudsEnd ?? '—'}`}
            </span>
          )
        }
      },
      {
        id: 'likelihood',
        header: 'Likelihood',
        cell: ({ row }) => {
          const s = row.original
          return (
            <span className="tabular">{`${s.likelihoodBefore ?? '—'}→${s.likelihoodAfter ?? '—'}%`}</span>
          )
        }
      },
      {
        id: 'wearable',
        header: 'Wearable',
        cell: ({ row }) =>
          row.original.wearableMode !== 'not_used' ? (
            <StatusPill tone="info" label="Wearable data" />
          ) : (
            <StatusPill tone="neutral" label="Self-report" />
          )
      },
      {
        id: 'reflection',
        header: 'Reflection',
        cell: ({ row }) => <StatusPill status={row.original.reflectionStatus} />
      },
      {
        id: 'review',
        header: 'Review',
        cell: ({ row }) => <StatusPill status={row.original.reviewStatus} />
      }
    ],
    []
  )

  const items = data?.items ?? []
  const total = data?.meta.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / filters.pageSize))
  const page = filters.page

  return (
    <div>
      <PageHeader title="Sessions" subtitle="Review completed and in-progress exposure sessions." />

      <TableToolbar>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden
          />
          <input
            className="qt-input w-64 pl-9"
            type="search"
            placeholder="Search patient or exercise…"
            value={filters.search ?? ''}
            onChange={onSearch}
            aria-label="Search sessions"
          />
        </div>

        <select
          className={SELECT_CLASS}
          value={filters.exposureType ?? ''}
          onChange={(e) => update('exposureType', (e.target.value || undefined) as ExposureType | undefined)}
          aria-label="Filter by exposure type"
        >
          <option value="">All exposure types</option>
          {EXPOSURE_TYPES.map((v) => (
            <option key={v} value={v}>
              {labelFor(v)}
            </option>
          ))}
        </select>

        <select
          className={SELECT_CLASS}
          value={filters.status ?? ''}
          onChange={(e) => update('status', (e.target.value || undefined) as SessionStatus | undefined)}
          aria-label="Filter by session status"
        >
          <option value="">All statuses</option>
          {SESSION_STATUSES.map((v) => (
            <option key={v} value={v}>
              {labelFor(v)}
            </option>
          ))}
        </select>

        <select
          className={SELECT_CLASS}
          value={filters.reviewStatus ?? ''}
          onChange={(e) => update('reviewStatus', (e.target.value || undefined) as ReviewStatus | undefined)}
          aria-label="Filter by review status"
        >
          <option value="">All review statuses</option>
          {REVIEW_STATUSES.map((v) => (
            <option key={v} value={v}>
              {labelFor(v)}
            </option>
          ))}
        </select>

        <label className="flex items-center gap-2 text-sm text-ink-secondary">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-line text-brand-primary focus:ring-brand-primary/30"
            checked={filters.patientRequestedReview ?? false}
            onChange={(e) => update('patientRequestedReview', e.target.checked ? true : undefined)}
          />
          Patient requested review
        </label>

        <button className="qt-btn-ghost" onClick={() => setFilters(INITIAL_FILTERS)}>
          <X className="h-4 w-4" aria-hidden /> Clear filters
        </button>
      </TableToolbar>

      <DataTable<ExposureSession>
        columns={columns}
        data={items}
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        emptyTitle="No sessions match these filters"
        emptyDescription="Try adjusting or clearing the filters above."
        onRowClick={(row) => navigate(`/sessions/${row.id}`)}
        caption="Exposure sessions"
        getRowId={(row) => row.id}
      />

      {total > 0 && (
        <div className="mt-4 flex items-center justify-between text-sm text-ink-secondary">
          <span className="tabular">
            {total} session{total === 1 ? '' : 's'} · page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              className="qt-btn-secondary"
              disabled={page <= 1}
              onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden /> Previous
            </button>
            <button
              className="qt-btn-secondary"
              disabled={page >= totalPages}
              onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
            >
              Next <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
