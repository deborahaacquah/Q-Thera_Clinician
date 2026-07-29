import { useState } from 'react'
import { FileDown, Eye, FileText } from 'lucide-react'
import { useExportReport, usePatients, useReportPreview } from '../../hooks/queries'
import { PageHeader, SimulatedDataBadge } from '../../components/common/primitives'
import { EmptyState } from '../../components/feedback/states'
import { useToast } from '../../components/common/toast'
import { useAuthStore } from '../../stores/auth-store'
import { REPORT_FOOTER } from '@shared/constants'
import { REPORT_TYPES, labelFor } from '@shared/domain/enums'
import { formatDateTime } from '@shared/utilities/format'
import type { ReportPreview } from '@shared/ipc/api'
import type { ReportOptions } from '@shared/validation/schemas'
import type { ReportType } from '@shared/domain/enums'

const INCLUDE_TOGGLES: Array<{ key: keyof ReportOptions; label: string }> = [
  { key: 'includeReflection', label: 'Reflection' },
  { key: 'includeSuds', label: 'SUDS' },
  { key: 'includeEvents', label: 'Events' },
  { key: 'includeHeartRate', label: 'Heart rate' },
  { key: 'includeHrv', label: 'HRV' },
  { key: 'includeDataQuality', label: 'Data-quality limitations' },
  { key: 'includeClinicianNotes', label: 'Clinician notes' },
  { key: 'includeLearningStatements', label: 'Learning statements' }
]

export function ReportsPage() {
  const can = useAuthStore((s) => s.can)
  const { notify } = useToast()
  const { data: patients } = usePatients({ page: 1, pageSize: 100 })
  const previewMutation = useReportPreview()
  const exportMutation = useExportReport()
  const [preview, setPreview] = useState<ReportPreview | null>(null)

  const [options, setOptions] = useState<ReportOptions>({
    type: 'individual_session',
    patientId: null,
    rangeStart: null,
    rangeEnd: null,
    exerciseId: null,
    includeReflection: true,
    includeSuds: true,
    includeEvents: true,
    includeHeartRate: true,
    includeHrv: false,
    includeDataQuality: true,
    includeClinicianNotes: true,
    includeLearningStatements: true
  })

  if (!can('export_reports')) {
    return (
      <div>
        <PageHeader title="Reports" />
        <EmptyState title="Permission required" description="You do not have permission to export reports." />
      </div>
    )
  }

  const set = <K extends keyof ReportOptions>(key: K, value: ReportOptions[K]) =>
    setOptions((o) => ({ ...o, [key]: value }))

  const generate = async () => {
    try {
      setPreview(await previewMutation.mutateAsync(options))
    } catch (e) {
      notify('error', 'Could not generate preview', (e as Error).message)
    }
  }

  const exportPdf = async () => {
    try {
      const result = await exportMutation.mutateAsync(options)
      if (result.cancelled) notify('info', 'Export cancelled')
      else notify('success', 'Report exported', `Saved to ${result.savedPath}`)
    } catch (e) {
      notify('error', 'Export failed', (e as Error).message)
    }
  }

  return (
    <div>
      <PageHeader title="Reports" subtitle="Build session and progress reports for clinical discussion." />
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <section className="qt-card h-fit space-y-4 p-5" aria-label="Report options">
          <div>
            <label className="qt-label" htmlFor="rep-type">
              Report type
            </label>
            <select
              id="rep-type"
              className="qt-input"
              value={options.type}
              onChange={(e) => set('type', e.target.value as ReportType)}
            >
              {REPORT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {labelFor(t)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="qt-label" htmlFor="rep-patient">
              Patient
            </label>
            <select
              id="rep-patient"
              className="qt-input"
              value={options.patientId ?? ''}
              onChange={(e) => set('patientId', e.target.value || null)}
            >
              <option value="">All patients</option>
              {patients?.items.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.displayName}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="qt-label" htmlFor="rep-start">
                From
              </label>
              <input
                id="rep-start"
                type="date"
                className="qt-input"
                value={options.rangeStart?.slice(0, 10) ?? ''}
                onChange={(e) => set('rangeStart', e.target.value ? new Date(e.target.value).toISOString() : null)}
              />
            </div>
            <div>
              <label className="qt-label" htmlFor="rep-end">
                To
              </label>
              <input
                id="rep-end"
                type="date"
                className="qt-input"
                value={options.rangeEnd?.slice(0, 10) ?? ''}
                onChange={(e) => set('rangeEnd', e.target.value ? new Date(e.target.value).toISOString() : null)}
              />
            </div>
          </div>
          <fieldset>
            <legend className="qt-label">Include</legend>
            <div className="grid grid-cols-2 gap-1">
              {INCLUDE_TOGGLES.map(({ key, label }) => (
                <label key={key} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={Boolean(options[key])}
                    onChange={(e) => set(key, e.target.checked as ReportOptions[typeof key])}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex gap-2">
            <button className="qt-btn-secondary flex-1" onClick={generate} disabled={previewMutation.isPending}>
              <Eye className="h-4 w-4" aria-hidden /> Preview
            </button>
            <button className="qt-btn-primary flex-1" onClick={exportPdf} disabled={exportMutation.isPending}>
              <FileDown className="h-4 w-4" aria-hidden /> Export PDF
            </button>
          </div>
        </section>

        <section className="qt-card p-6" aria-label="Report preview">
          {!preview ? (
            <EmptyState
              icon={<FileText className="h-8 w-8" aria-hidden />}
              title="No preview yet"
              description="Choose options and select Preview to build a live report."
            />
          ) : (
            <div>
              {preview.containsSimulated && (
                <div className="mb-3">
                  <SimulatedDataBadge />
                </div>
              )}
              <h2 className="text-xl font-bold text-ink-heading">{preview.title}</h2>
              <p className="text-xs text-ink-muted">Generated {formatDateTime(preview.generatedAt)}</p>
              <div className="mt-4 space-y-4">
                {preview.sections.map((section, i) => (
                  <div key={i} className="rounded-lg border border-line p-3">
                    <h3 className="mb-2 text-sm font-semibold text-brand-primary">{section.heading}</h3>
                    <dl className="space-y-1">
                      {section.rows.map((row, j) => (
                        <div key={j} className="flex justify-between gap-4 text-sm">
                          <dt className="text-ink-muted">{row.label}</dt>
                          <dd className="text-right text-ink">{row.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-1 border-t border-line pt-3">
                {preview.narrative.map((n, i) => (
                  <p key={i} className="text-xs text-ink-secondary">
                    {n}
                  </p>
                ))}
              </div>
              <p className="mt-4 border-t border-line pt-3 text-xs text-ink-muted">{REPORT_FOOTER}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
