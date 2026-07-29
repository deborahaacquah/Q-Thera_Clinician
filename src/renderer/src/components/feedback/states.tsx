import type { ReactNode } from 'react'
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react'
import { cn } from '../../utils/cn'
import { QTheraError } from '../../services/client'

export function LoadingSkeleton({ rows = 4, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('space-y-3', className)} role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading…</span>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-14 animate-pulse rounded-xl bg-brand-lavender/60" />
      ))}
    </div>
  )
}

export function EmptyState({
  title,
  description,
  icon,
  action
}: {
  title: string
  description?: string
  icon?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-line bg-surface-card px-6 py-12 text-center">
      <div className="mb-3 text-brand-primary">{icon ?? <Inbox className="h-8 w-8" aria-hidden />}</div>
      <h3 className="text-base font-semibold text-ink-heading">{title}</h3>
      {description && <p className="mt-1 max-w-md text-sm text-ink-secondary">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message =
    error instanceof QTheraError
      ? error.message
      : error instanceof Error
        ? error.message
        : 'Something went wrong.'
  const code = error instanceof QTheraError ? error.code : undefined
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-card border border-clinical-amber/40 bg-clinical-amber/5 px-6 py-10 text-center"
    >
      <AlertTriangle className="mb-2 h-7 w-7 text-clinical-amber" aria-hidden />
      <h3 className="text-base font-semibold text-ink-heading">Unable to load this view</h3>
      <p className="mt-1 max-w-md text-sm text-ink-secondary">{message}</p>
      {code && <p className="mt-1 text-xs text-ink-muted">Reference: {code}</p>}
      {onRetry && (
        <button className="qt-btn-secondary mt-4" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" aria-hidden /> Try again
        </button>
      )}
    </div>
  )
}
