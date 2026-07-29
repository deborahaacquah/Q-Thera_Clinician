import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, Check, CheckCheck, ExternalLink } from 'lucide-react'
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications
} from '../../hooks/queries'
import { LoadingSkeleton, ErrorState, EmptyState } from '../../components/feedback/states'
import { PageHeader, StatusPill } from '../../components/common/primitives'
import { useToast } from '../../components/common/toast'
import type { NotificationType } from '@shared/domain/enums'
import { relativeTime } from '@shared/utilities/format'

const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  review_required: 'Review required',
  patient_message: 'Patient message',
  session: 'Session',
  exercise: 'Exercise',
  appointment: 'Appointment',
  wearable: 'Wearable',
  data_sync: 'Data sync',
  consent: 'Consent',
  organisation: 'Organisation'
}

export function NotificationsPage() {
  const { notify } = useToast()
  const [unreadOnly, setUnreadOnly] = useState(false)
  const { data, isLoading, error, refetch } = useNotifications(unreadOnly)
  const markRead = useMarkNotificationRead()
  const markAllRead = useMarkAllNotificationsRead()

  const notifications = data ?? []
  const hasUnread = notifications.some((n) => n.readAt === null)

  const onMarkRead = async (id: string) => {
    try {
      await markRead.mutateAsync(id)
    } catch (e) {
      notify('error', 'Could not update notification', (e as Error).message)
    }
  }

  const onMarkAll = async () => {
    try {
      await markAllRead.mutateAsync()
      notify('success', 'All notifications marked read')
    } catch (e) {
      notify('error', 'Could not update notifications', (e as Error).message)
    }
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Updates about reviews, messages, sessions and your organisation."
        actions={
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-sm text-ink-secondary">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-line text-brand-primary focus:ring-brand-primary/30"
                checked={unreadOnly}
                onChange={(e) => setUnreadOnly(e.target.checked)}
              />
              Unread only
            </label>
            <button
              className="qt-btn-secondary"
              onClick={onMarkAll}
              disabled={!hasUnread || markAllRead.isPending}
            >
              <CheckCheck className="h-4 w-4" aria-hidden /> Mark all read
            </button>
          </div>
        }
      />

      {isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : notifications.length === 0 ? (
        <EmptyState
          title={unreadOnly ? 'No unread notifications' : 'No notifications'}
          description={
            unreadOnly
              ? 'You are all caught up on unread items.'
              : 'New updates about your patients and organisation will appear here.'
          }
          icon={<Bell className="h-8 w-8" aria-hidden />}
        />
      ) : (
        <ul className="space-y-2">
          {notifications.map((n) => {
            const unread = n.readAt === null
            return (
              <li key={n.id} className="qt-card flex items-start gap-3 p-4">
                <span className="mt-1.5 flex h-2.5 w-2.5 shrink-0 items-center justify-center">
                  {unread && (
                    <span className="h-2.5 w-2.5 rounded-full bg-brand-primary" aria-label="Unread" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-ink-heading">{n.title}</span>
                    <StatusPill tone="info" label={NOTIFICATION_TYPE_LABELS[n.type]} />
                  </div>
                  <p className="mt-0.5 text-sm text-ink-secondary">{n.message}</p>
                  <p className="mt-1 text-xs text-ink-muted">{relativeTime(n.createdAt)}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {n.relatedEntityType === 'session' && n.relatedEntityId && (
                    <Link to={`/sessions/${n.relatedEntityId}`} className="qt-btn-ghost px-2 py-1 text-xs">
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden /> Open
                    </Link>
                  )}
                  {unread && (
                    <button
                      className="qt-btn-secondary px-2 py-1 text-xs"
                      onClick={() => onMarkRead(n.id)}
                      disabled={markRead.isPending}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden /> Mark read
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
