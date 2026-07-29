import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useQueryClient } from '@tanstack/react-query'
import { Upload, FileText, UserPlus } from 'lucide-react'
import { useAssignResource, usePatients, useResources } from '../../hooks/queries'
import { PageHeader, StatusPill } from '../../components/common/primitives'
import { AccessibleModal } from '../../components/common/modal'
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/feedback/states'
import { useToast } from '../../components/common/toast'
import { useAuthStore } from '../../stores/auth-store'
import { api, unwrap } from '../../services/client'
import { RESOURCE_TYPES, labelFor } from '@shared/domain/enums'
import { formatDate } from '@shared/utilities/format'
import type { Resource } from '@shared/domain/models'
import type { ImportResourceInput, ResourceFilters } from '@shared/validation/schemas'
import type { ResourceType } from '@shared/domain/enums'

const AUDIENCES = ['patient', 'clinician', 'team', 'mixed'] as const

export function ResourcesPage() {
  const can = useAuthStore((s) => s.can)
  const [filters, setFilters] = useState<ResourceFilters>({})
  const { data, isLoading, error, refetch } = useResources(filters)
  const [importOpen, setImportOpen] = useState(false)
  const [assignFor, setAssignFor] = useState<Resource | null>(null)

  return (
    <div>
      <PageHeader
        title="Resources Library"
        subtitle="Guides, worksheets and tools to support your practice."
        actions={
          can('manage_resources') && (
            <button className="qt-btn-primary" onClick={() => setImportOpen(true)}>
              <Upload className="h-4 w-4" aria-hidden /> Import resource
            </button>
          )
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          className="qt-input max-w-xs"
          placeholder="Search resources…"
          value={filters.search ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value || undefined }))}
          aria-label="Search resources"
        />
        <select
          className="qt-input max-w-[14rem]"
          value={filters.type ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, type: (e.target.value || undefined) as ResourceType | undefined }))}
          aria-label="Filter by type"
        >
          <option value="">All types</option>
          {RESOURCE_TYPES.map((t) => (
            <option key={t} value={t}>
              {labelFor(t)}
            </option>
          ))}
        </select>
        <button className="qt-btn-ghost" onClick={() => setFilters({})}>
          Clear filters
        </button>
      </div>

      {isLoading && <LoadingSkeleton rows={4} />}
      {error && <ErrorState error={error} onRetry={() => refetch()} />}
      {data && data.length === 0 && (
        <EmptyState title="No resources found" description="Try a different search, or import a new resource." />
      )}
      {data && data.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((r) => (
            <article key={r.id} className="qt-card flex flex-col p-4">
              <div className="mb-2 flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-lavender text-brand-primary">
                  <FileText className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h3 className="font-semibold text-ink-heading">{r.title}</h3>
                  <p className="text-xs text-ink-muted">
                    {labelFor(r.type)} · {r.format} · {r.language}
                  </p>
                </div>
              </div>
              <p className="mb-3 flex-1 text-sm text-ink-secondary">{r.description}</p>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <StatusPill status={r.reviewStatus} />
                <span className="qt-pill bg-line/40 text-ink-secondary">{labelFor(r.audience)}</span>
                {r.assignedPatientCount > 0 && (
                  <span className="text-xs text-ink-muted">Assigned to {r.assignedPatientCount}</span>
                )}
              </div>
              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span>Updated {formatDate(r.updatedAt)}</span>
                {can('manage_resources') && (
                  <button className="qt-btn-secondary px-2 py-1 text-xs" onClick={() => setAssignFor(r)}>
                    <UserPlus className="h-3.5 w-3.5" aria-hidden /> Assign
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <ImportResourceModal open={importOpen} onOpenChange={setImportOpen} />
      <AssignResourceModal resource={assignFor} onClose={() => setAssignFor(null)} />
    </div>
  )
}

function ImportResourceModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { notify } = useToast()
  const qc = useQueryClient()
  const [submitting, setSubmitting] = useState(false)
  const { register, handleSubmit, reset } = useForm<ImportResourceInput>({
    defaultValues: { title: '', description: '', type: 'patient_education', audience: 'patient', language: 'English' }
  })

  const onSubmit = handleSubmit(async (values) => {
    setSubmitting(true)
    try {
      await unwrap(api().resources.importFile(values))
      notify('success', 'Resource imported', 'The file was copied into the managed library.')
      qc.invalidateQueries({ queryKey: ['resources'] })
      reset()
      onOpenChange(false)
    } catch (e) {
      const msg = (e as Error).message
      // A cancelled OS file dialog is expected, not an error.
      notify(msg.includes('cancel') ? 'info' : 'error', msg.includes('cancel') ? 'Import cancelled' : 'Import failed', msg)
    } finally {
      setSubmitting(false)
    }
  })

  return (
    <AccessibleModal
      open={open}
      onOpenChange={onOpenChange}
      title="Import resource"
      description="You will be prompted to choose a file. It is copied into an application-managed directory."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="qt-label" htmlFor="res-title">
            Title
          </label>
          <input id="res-title" className="qt-input" {...register('title', { required: true })} />
        </div>
        <div>
          <label className="qt-label" htmlFor="res-desc">
            Description
          </label>
          <textarea id="res-desc" className="qt-input min-h-20" {...register('description')} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="qt-label" htmlFor="res-type">
              Type
            </label>
            <select id="res-type" className="qt-input" {...register('type')}>
              {RESOURCE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {labelFor(t)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="qt-label" htmlFor="res-aud">
              Audience
            </label>
            <select id="res-aud" className="qt-input" {...register('audience')}>
              {AUDIENCES.map((a) => (
                <option key={a} value={a}>
                  {labelFor(a)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="text-xs text-ink-muted">Allowed: PDF, XLSX, DOCX, TXT, MD · Maximum 25 MB.</p>
        <div className="flex justify-end gap-2">
          <button type="button" className="qt-btn-secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </button>
          <button type="submit" className="qt-btn-primary" disabled={submitting}>
            Choose file & import
          </button>
        </div>
      </form>
    </AccessibleModal>
  )
}

function AssignResourceModal({ resource, onClose }: { resource: Resource | null; onClose: () => void }) {
  const { notify } = useToast()
  const assign = useAssignResource()
  const { data: patients } = usePatients({ page: 1, pageSize: 100 })
  const [patientId, setPatientId] = useState('')

  const submit = async () => {
    if (!resource || !patientId) return
    try {
      await assign.mutateAsync({ resourceId: resource.id, patientId })
      notify('success', 'Resource assigned')
      setPatientId('')
      onClose()
    } catch (e) {
      notify('error', 'Could not assign resource', (e as Error).message)
    }
  }

  return (
    <AccessibleModal open={Boolean(resource)} onOpenChange={(o) => !o && onClose()} title="Assign resource to patient">
      <p className="mb-3 text-sm text-ink-secondary">{resource?.title}</p>
      <label className="qt-label" htmlFor="assign-patient">
        Patient
      </label>
      <select
        id="assign-patient"
        className="qt-input"
        value={patientId}
        onChange={(e) => setPatientId(e.target.value)}
      >
        <option value="">Select…</option>
        {patients?.items.map((p) => (
          <option key={p.id} value={p.id}>
            {p.displayName}
          </option>
        ))}
      </select>
      <div className="mt-6 flex justify-end gap-2">
        <button className="qt-btn-secondary" onClick={onClose}>
          Cancel
        </button>
        <button className="qt-btn-primary" onClick={submit} disabled={!patientId || assign.isPending}>
          Assign
        </button>
      </div>
    </AccessibleModal>
  )
}
