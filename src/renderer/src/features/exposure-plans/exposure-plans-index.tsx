import { Link } from 'react-router-dom'
import { usePatients } from '../../hooks/queries'
import { ErrorState, LoadingSkeleton } from '../../components/feedback/states'
import { PageHeader, PatientAvatar } from '../../components/common/primitives'

export function ExposurePlansIndexPage() {
  const { data, isLoading, error, refetch } = usePatients({ page: 1, pageSize: 100 })

  return (
    <div>
      <PageHeader title="Exposure Plans" subtitle="Select a patient to review or adjust their exposure hierarchy." />
      {isLoading && <LoadingSkeleton rows={5} />}
      {error && <ErrorState error={error} onRetry={() => refetch()} />}
      {data && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {data.items.map((p) => (
            <Link
              key={p.id}
              to={`/patients/${p.id}/exposure-plan`}
              className="qt-card flex items-center gap-3 p-4 transition-shadow hover:shadow-raised"
            >
              <PatientAvatar initials={p.initials} id={p.id} />
              <div className="min-w-0">
                <p className="font-medium text-ink-heading">{p.displayName}</p>
                <p className="truncate text-xs text-ink-muted">{p.treatmentFocus}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
