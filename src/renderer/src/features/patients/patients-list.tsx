import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import type { ColumnDef } from '@tanstack/react-table'
import { UserPlus, ChevronLeft, ChevronRight } from 'lucide-react'
import { DataTable, TableToolbar } from '../../components/tables/data-table'
import { PageHeader, PatientAvatar, StatusPill } from '../../components/common/primitives'
import { AccessibleModal } from '../../components/common/modal'
import { useToast } from '../../components/common/toast'
import { useCreatePatient, usePatients, useTeam } from '../../hooks/queries'
import { useAuthStore } from '../../stores/auth-store'
import { formatDate } from '@shared/utilities/format'
import type { Patient } from '@shared/domain/models'
import type { CreatePatientInput, PatientFilters } from '@shared/validation/schemas'

const STATUS_OPTIONS = ['active', 'inactive', 'on_hold', 'archived'] as const

export function PatientsListPage() {
  const navigate = useNavigate()
  const can = useAuthStore((s) => s.can)
  const [filters, setFilters] = useState<PatientFilters>({ page: 1, pageSize: 8 })
  const { data, isLoading, error, refetch } = usePatients(filters)
  const [addOpen, setAddOpen] = useState(false)

  const columns = useMemo<ColumnDef<Patient, unknown>[]>(
    () => [
      {
        header: 'Patient',
        accessorKey: 'displayName',
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <PatientAvatar initials={row.original.initials} id={row.original.id} size="sm" />
            <div>
              <p className="font-medium text-ink-heading">{row.original.displayName}</p>
              <p className="text-xs text-ink-muted">{row.original.patientReference}</p>
            </div>
          </div>
        )
      },
      { header: 'Assigned clinician', accessorKey: 'assignedClinicianName' },
      { header: 'Current treatment focus', accessorKey: 'treatmentFocus' },
      {
        header: 'Last practice',
        accessorKey: 'lastActivityAt',
        cell: ({ getValue }) => formatDate(getValue() as string | null)
      },
      {
        header: 'Consent',
        accessorKey: 'consentStatus',
        cell: ({ getValue }) => <StatusPill status={getValue() as string} />
      },
      {
        header: 'Next appointment',
        accessorKey: 'nextAppointmentAt',
        cell: ({ getValue }) => formatDate(getValue() as string | null)
      },
      {
        header: 'Status',
        accessorKey: 'status',
        cell: ({ getValue }) => <StatusPill status={getValue() as string} />
      }
    ],
    []
  )

  const total = data?.meta.total ?? 0
  const pageCount = Math.max(1, Math.ceil(total / filters.pageSize))

  return (
    <div>
      <PageHeader
        title="Patients"
        subtitle="Search and review the patients assigned within your organisation."
        actions={
          can('assign_exercises') && (
            <button className="qt-btn-primary" onClick={() => setAddOpen(true)}>
              <UserPlus className="h-4 w-4" aria-hidden /> Add patient
            </button>
          )
        }
      />

      <TableToolbar>
        <input
          className="qt-input max-w-xs"
          placeholder="Search by name, focus or reference…"
          value={filters.search ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value || undefined, page: 1 }))}
          aria-label="Search patients"
        />
        <select
          className="qt-input max-w-[10rem]"
          value={filters.status ?? ''}
          onChange={(e) =>
            setFilters((f) => ({ ...f, status: (e.target.value || undefined) as PatientFilters['status'], page: 1 }))
          }
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button className="qt-btn-ghost" onClick={() => setFilters({ page: 1, pageSize: 8 })}>
          Clear filters
        </button>
      </TableToolbar>

      <DataTable
        columns={columns}
        data={data?.items ?? []}
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        onRowClick={(row) => navigate(`/patients/${row.id}`)}
        emptyTitle="No patients found"
        emptyDescription="Try adjusting your search or filters."
        caption="Patient list"
      />

      {total > 0 && (
        <div className="mt-3 flex items-center justify-between text-sm text-ink-secondary">
          <span>
            Showing {(filters.page - 1) * filters.pageSize + 1}–
            {Math.min(filters.page * filters.pageSize, total)} of {total} patients
          </span>
          <div className="flex items-center gap-2">
            <button
              className="qt-btn-secondary px-2 py-1"
              disabled={filters.page <= 1}
              onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </button>
            <span className="tabular">
              {filters.page} / {pageCount}
            </span>
            <button
              className="qt-btn-secondary px-2 py-1"
              disabled={filters.page >= pageCount}
              onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      )}

      <AddPatientModal open={addOpen} onOpenChange={setAddOpen} />
    </div>
  )
}

function AddPatientModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { notify } = useToast()
  const createPatient = useCreatePatient()
  const { data: team } = useTeam()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<CreatePatientInput>()

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createPatient.mutateAsync(values)
      notify('success', 'Patient added', `${values.displayName} was created.`)
      reset()
      onOpenChange(false)
    } catch (e) {
      notify('error', 'Could not add patient', (e as Error).message)
    }
  })

  return (
    <AccessibleModal open={open} onOpenChange={onOpenChange} title="Add patient" description="Create a new patient record.">
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="qt-label" htmlFor="displayName">
            Display name
          </label>
          <input id="displayName" className="qt-input" {...register('displayName', { required: 'Enter a name.' })} />
          {errors.displayName && <p className="mt-1 text-xs text-clinical-terracotta">{errors.displayName.message}</p>}
        </div>
        <div>
          <label className="qt-label" htmlFor="pronouns">
            Pronouns
          </label>
          <input id="pronouns" className="qt-input" placeholder="e.g. she/her" {...register('pronouns')} />
        </div>
        <div>
          <label className="qt-label" htmlFor="treatmentFocus">
            Current treatment focus
          </label>
          <input
            id="treatmentFocus"
            className="qt-input"
            {...register('treatmentFocus', { required: 'Describe the treatment focus.' })}
          />
          {errors.treatmentFocus && (
            <p className="mt-1 text-xs text-clinical-terracotta">{errors.treatmentFocus.message}</p>
          )}
        </div>
        <div>
          <label className="qt-label" htmlFor="assignedClinicianId">
            Assigned clinician
          </label>
          <select
            id="assignedClinicianId"
            className="qt-input"
            {...register('assignedClinicianId', { required: 'Select a clinician.' })}
          >
            <option value="">Select…</option>
            {team?.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title} {m.firstName} {m.lastName}
              </option>
            ))}
          </select>
          {errors.assignedClinicianId && (
            <p className="mt-1 text-xs text-clinical-terracotta">{errors.assignedClinicianId.message}</p>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="qt-btn-secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </button>
          <button type="submit" className="qt-btn-primary" disabled={createPatient.isPending}>
            Add patient
          </button>
        </div>
      </form>
    </AccessibleModal>
  )
}
