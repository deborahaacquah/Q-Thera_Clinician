import { Link } from 'react-router-dom'
import { BarChart3, ChevronRight } from 'lucide-react'
import { usePatients } from '../../hooks/queries'
import { ErrorState, LoadingSkeleton, EmptyState } from '../../components/feedback/states'
import { PageHeader, PatientAvatar } from '../../components/common/primitives'

export function AnalyticsIndexPage() {
  const { data, isLoading, error, refetch } = usePatients({ page: 1, pageSize: 100 })

  return (
    <div>
      <PageHeader
        title="Analytics"
        subtitle="Patient-specific descriptive analytics. Q-Thera does not rank patients or generate a universal progress score."
      />
      {isLoading && <LoadingSkeleton rows={5} />}
      {error && <ErrorState error={error} onRetry={() => refetch()} />}
      {data && data.items.length === 0 && (
        <EmptyState
          title="No patients to analyse"
          description="Patient-specific analytics appear here once patients are connected."
          icon={<BarChart3 className="h-8 w-8" aria-hidden />}
        />
      )}
      {data && data.items.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {data.items.map((patient) => (
            <Link
              key={patient.id}
              to={`/patients/${patient.id}/analytics`}
              className="qt-card flex items-center gap-3 p-4 transition-shadow hover:shadow-raised"
            >
              <PatientAvatar initials={patient.initials} id={patient.id} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink-heading">{patient.displayName}</p>
                <p className="truncate text-xs text-ink-muted">{patient.treatmentFocus}</p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
