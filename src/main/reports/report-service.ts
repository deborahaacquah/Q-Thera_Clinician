import type { AppContext } from '../services/app-context'
import type { ReportPreview } from '@shared/ipc/api'
import type { ReportOptions } from '@shared/validation/schemas'
import { labelFor } from '@shared/domain/enums'
import { formatDate, formatDateTime, formatDurationLong } from '@shared/utilities/format'
import { REPORT_FOOTER, SIMULATED_DATA_LABEL } from '@shared/constants'

// Builds a descriptive report preview. Never emits success/failure verdicts,
// scores or rankings. Only includes fields the clinician selected.
export function buildReportPreview(ctx: AppContext, options: ReportOptions): ReportPreview {
  const patient = options.patientId ? ctx.repos.patients.getById(options.patientId) : null
  const sessions = ctx.repos.sessions.list({
    patientId: options.patientId ?? undefined,
    exerciseId: options.exerciseId ?? undefined,
    rangeStart: options.rangeStart ?? undefined,
    rangeEnd: options.rangeEnd ?? undefined,
    page: 1,
    pageSize: 100
  }).items

  const containsSimulated = sessions.some((s) => s.isSimulated)
  const sections: ReportPreview['sections'] = []

  sections.push({
    heading: 'Report details',
    rows: [
      { label: 'Report type', value: labelForReport(options.type) },
      { label: 'Patient', value: patient?.displayName ?? 'All patients' },
      { label: 'Treatment focus', value: patient?.treatmentFocus ?? '—' },
      {
        label: 'Date range',
        value:
          options.rangeStart || options.rangeEnd
            ? `${formatDate(options.rangeStart)} – ${formatDate(options.rangeEnd)}`
            : 'All available'
      },
      { label: 'Sessions included', value: String(sessions.length) },
      { label: 'Data source', value: containsSimulated ? SIMULATED_DATA_LABEL : 'Mixed / recorded' }
    ]
  })

  for (const s of sessions.slice(0, 20)) {
    const rows: Array<{ label: string; value: string }> = [
      { label: 'Exercise', value: s.exerciseTitle },
      { label: 'Date', value: formatDateTime(s.startedAt) },
      { label: 'Completion', value: labelFor(s.status) },
      { label: 'Duration', value: formatDurationLong(s.durationSeconds) }
    ]
    if (options.includeSuds)
      rows.push({
        label: 'SUDS (start / peak / end)',
        value: `${s.sudsStart ?? '—'} / ${s.sudsPeak ?? '—'} / ${s.sudsEnd ?? '—'}`
      })
    rows.push({
      label: 'Predicted likelihood (before → after)',
      value: `${s.likelihoodBefore ?? '—'}% → ${s.likelihoodAfter ?? '—'}%`
    })
    if (options.includeHeartRate)
      rows.push({
        label: 'Heart rate (baseline / peak / ending)',
        value: `${s.baselineHeartRate ?? '—'} / ${s.peakHeartRate ?? '—'} / ${s.endingHeartRate ?? '—'} bpm`
      })
    if (options.includeDataQuality)
      rows.push({ label: 'Data quality', value: labelFor(s.dataQuality) })
    if (options.includeLearningStatements && s.learningStatement)
      rows.push({ label: 'Learning statement', value: s.learningStatement })
    sections.push({ heading: s.exerciseTitle + ' — ' + formatDate(s.startedAt), rows })
  }

  const narrative: string[] = [
    'This report presents descriptive session information to support clinical discussion.',
    'SUDS changes and physiological values are contextual and do not independently determine progress.',
    REPORT_FOOTER
  ]
  if (containsSimulated) narrative.unshift(`Contains ${SIMULATED_DATA_LABEL}.`)

  return {
    title: `${labelForReport(options.type)}${patient ? ' — ' + patient.displayName : ''}`,
    generatedAt: new Date().toISOString(),
    containsSimulated,
    sections,
    narrative
  }
}

function labelForReport(type: ReportOptions['type']): string {
  const map: Record<ReportOptions['type'], string> = {
    individual_session: 'Individual session report',
    patient_progress: 'Patient progress summary',
    exposure_practice: 'Exposure-practice summary',
    prediction_outcome: 'Prediction-versus-outcome summary',
    reflection_summary: 'Reflection summary',
    data_quality: 'Data-quality report',
    exercise_adherence: 'Exercise-adherence summary'
  }
  return map[type]
}

// Renders the preview to a printable HTML document (used by printToPDF).
export function reportToHtml(preview: ReportPreview): string {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  const sectionsHtml = preview.sections
    .map(
      (sec) => `
      <section>
        <h2>${esc(sec.heading)}</h2>
        <table>${sec.rows
          .map((r) => `<tr><th>${esc(r.label)}</th><td>${esc(r.value)}</td></tr>`)
          .join('')}</table>
      </section>`
    )
    .join('')
  const badge = preview.containsSimulated
    ? `<div class="badge">${esc(SIMULATED_DATA_LABEL)}</div>`
    : ''
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    * { font-family: 'Segoe UI', Arial, sans-serif; color: #20202A; }
    body { margin: 40px; }
    h1 { color: #12142F; font-size: 22px; }
    h2 { color: #2F1B73; font-size: 15px; border-bottom: 1px solid #E4E3E8; padding-bottom: 4px; margin-top: 24px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { text-align: left; color: #696977; width: 40%; padding: 4px 8px; vertical-align: top; font-weight: 600; }
    td { padding: 4px 8px; }
    .badge { display: inline-block; background: #F1EEFF; color: #5B3FD6; border: 1px solid #7356E8;
      padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 600; margin-bottom: 12px; }
    .meta { color: #8A8997; font-size: 11px; }
    footer { margin-top: 32px; padding-top: 12px; border-top: 1px solid #E4E3E8; color: #696977; font-size: 11px; }
    .narrative p { font-size: 11px; color: #696977; margin: 4px 0; }
  </style></head><body>
    ${badge}
    <h1>${esc(preview.title)}</h1>
    <p class="meta">Generated ${esc(formatDateTime(preview.generatedAt))} · Q-Thera Clinician (prototype)</p>
    ${sectionsHtml}
    <div class="narrative">${preview.narrative.map((n) => `<p>${esc(n)}</p>`).join('')}</div>
    <footer>${esc(REPORT_FOOTER)}</footer>
  </body></html>`
}
