import { useNavigate } from 'react-router-dom'
import { Bell, Search } from 'lucide-react'
import { useAuthStore } from '../../stores/auth-store'
import { useSettingsStore } from '../../stores/settings-store'
import { useNotifications } from '../../hooks/queries'

export function TopBar({ onOpenSearch }: { onOpenSearch: () => void }) {
  const { session } = useAuthStore()
  const settings = useSettingsStore((s) => s.settings)
  const navigate = useNavigate()
  const { data: notifications } = useNotifications(true)
  const unread = notifications?.length ?? 0

  return (
    <header className="flex h-topbar shrink-0 items-center justify-between border-b border-line bg-surface-card px-6">
      <button
        onClick={onOpenSearch}
        className="flex w-80 items-center gap-2 rounded-lg border border-line bg-brand-lavender-light px-3 py-2 text-sm text-ink-muted hover:border-brand-primary/40"
      >
        <Search className="h-4 w-4" aria-hidden />
        <span>Search…</span>
        <kbd className="ml-auto rounded border border-line bg-white px-1.5 py-0.5 text-xs">Ctrl K</kbd>
      </button>

      <div className="flex items-center gap-4">
        {settings?.prototypeMode && (
          <span className="qt-pill border border-brand-secondary bg-brand-lavender text-brand-primary">
            Prototype environment
          </span>
        )}
        <span className="hidden text-sm text-ink-secondary md:inline">{session?.user.organisationName}</span>
        <button
          onClick={() => navigate('/notifications')}
          className="relative rounded-lg p-2 text-ink-secondary hover:bg-brand-lavender-light"
          aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        >
          <Bell className="h-5 w-5" aria-hidden />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] font-semibold text-white">
              {unread}
            </span>
          )}
        </button>
      </div>
    </header>
  )
}
