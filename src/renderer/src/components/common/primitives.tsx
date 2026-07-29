import type { ReactNode } from 'react'
import { cn } from '../../utils/cn'
import { labelFor } from '@shared/domain/enums'

/* --------------------------- PatientAvatar --------------------------- */
const AVATAR_TONES = [
  'bg-brand-lavender text-brand-primary',
  'bg-clinical-blue/15 text-clinical-blue',
  'bg-clinical-green/15 text-clinical-green',
  'bg-clinical-terracotta/15 text-clinical-terracotta',
  'bg-indigo-deep/10 text-indigo-deep'
]

export function PatientAvatar({
  initials,
  id,
  size = 'md'
}: {
  initials: string
  id?: string
  size?: 'sm' | 'md' | 'lg'
}) {
  const tone = AVATAR_TONES[hashString(id ?? initials) % AVATAR_TONES.length]
  const sizes = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-14 w-14 text-lg' }
  return (
    <span
      className={cn('inline-flex items-center justify-center rounded-full font-semibold', tone, sizes[size])}
      aria-hidden
    >
      {initials}
    </span>
  )
}

function hashString(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 0xffffffff
  return Math.abs(h)
}

/* ----------------------------- StatusPill ---------------------------- */
type Tone = 'neutral' | 'info' | 'positive' | 'attention' | 'caution' | 'brand'

const TONE_CLASSES: Record<Tone, string> = {
  neutral: 'bg-line/50 text-ink-secondary',
  info: 'bg-clinical-blue/12 text-clinical-blue',
  positive: 'bg-clinical-green/15 text-clinical-green',
  attention: 'bg-clinical-amber/15 text-clinical-amber',
  caution: 'bg-clinical-terracotta/15 text-clinical-terracotta',
  brand: 'bg-brand-lavender text-brand-primary'
}

// Status → tone mapping. Deliberately NEVER maps high SUDS / heart rate / early
// ending to a "danger" red; those use neutral/caution informational tones.
const STATUS_TONES: Record<string, Tone> = {
  awaiting_review: 'attention',
  in_review: 'info',
  reviewed: 'positive',
  follow_up_required: 'caution',
  active: 'positive',
  completed: 'positive',
  ended_early: 'caution',
  interrupted: 'caution',
  paused: 'neutral',
  reflection_pending: 'attention',
  draft: 'neutral',
  approved: 'info',
  repeat: 'brand',
  archived: 'neutral',
  submitted: 'positive',
  partial: 'attention',
  pending: 'neutral',
  none: 'neutral',
  current: 'positive',
  withdrawn: 'caution',
  expired: 'caution',
  connected: 'positive',
  disconnected: 'neutral',
  low_battery: 'attention',
  not_provisioned: 'neutral',
  good: 'positive',
  fair: 'info',
  limited: 'attention',
  unavailable: 'neutral',
  simulated: 'brand'
}

export function StatusPill({
  status,
  tone,
  label,
  icon
}: {
  status?: string
  tone?: Tone
  label?: string
  icon?: ReactNode
}) {
  const resolvedTone = tone ?? (status ? STATUS_TONES[status] ?? 'neutral' : 'neutral')
  return (
    <span className={cn('qt-pill', TONE_CLASSES[resolvedTone])}>
      {icon}
      {label ?? (status ? labelFor(status) : '')}
    </span>
  )
}

/* ------------------------------ MetricCard --------------------------- */
export function MetricCard({
  label,
  value,
  sublabel,
  icon,
  onClick
}: {
  label: string
  value: ReactNode
  sublabel?: ReactNode
  icon?: ReactNode
  onClick?: () => void
}) {
  const Wrapper = onClick ? 'button' : 'div'
  return (
    <Wrapper
      onClick={onClick}
      className={cn(
        'qt-card flex items-start gap-3 p-4 text-left',
        onClick && 'transition-shadow hover:shadow-raised'
      )}
    >
      {icon && (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-lavender text-brand-primary">
          {icon}
        </span>
      )}
      <div className="min-w-0">
        <p className="text-sm text-ink-secondary">{label}</p>
        <p className="tabular text-2xl font-semibold text-ink-heading">{value}</p>
        {sublabel && <p className="mt-0.5 text-xs text-ink-muted">{sublabel}</p>}
      </div>
    </Wrapper>
  )
}

/* ------------------------------ PageHeader --------------------------- */
export function PageHeader({
  title,
  subtitle,
  actions
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-ink-heading">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-secondary">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}

/* ------------------------- DataQuality / labels ---------------------- */
export function DataQualityBadge({ quality }: { quality: string }) {
  return <StatusPill status={quality} />
}

export function SimulatedDataBadge() {
  return (
    <span className="qt-pill border border-brand-secondary bg-brand-lavender text-brand-primary">
      Prototype / Simulated Data
    </span>
  )
}
