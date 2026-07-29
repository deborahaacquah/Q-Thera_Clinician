import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  ClipboardCheck,
  Users,
  CalendarClock,
  ListTree,
  BarChart3,
  MessagesSquare,
  BookOpen,
  FileText,
  UsersRound,
  Settings,
  HelpCircle,
  ShieldCheck,
  LogOut
} from 'lucide-react'
import { QTheraWordmark } from '../common/logo'
import { useAuthStore } from '../../stores/auth-store'
import { cn } from '../../utils/cn'
import { labelFor } from '@shared/domain/enums'

const NAV = [
  { to: '/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/review-queue', label: 'Review Queue', icon: ClipboardCheck },
  { to: '/patients', label: 'Patients', icon: Users },
  { to: '/sessions', label: 'Sessions', icon: CalendarClock },
  { to: '/exposure-plans', label: 'Exposure Plans', icon: ListTree },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/messages', label: 'Messages & Notes', icon: MessagesSquare },
  { to: '/resources', label: 'Resources', icon: BookOpen },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/team', label: 'Team', icon: UsersRound },
  { to: '/settings', label: 'Settings', icon: Settings }
]

export function Sidebar() {
  const { session, signOut } = useAuthStore()
  const user = session?.user

  return (
    <aside
      className="flex h-full w-sidebar shrink-0 flex-col bg-indigo-nav text-white"
      aria-label="Primary navigation"
    >
      <div className="px-5 py-5">
        <QTheraWordmark light />
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-brand-primary text-white'
                  : 'text-white/70 hover:bg-white/10 hover:text-white'
              )
            }
          >
            <Icon className="h-[18px] w-[18px]" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 border-t border-white/10 px-3 py-3">
        <a
          href="#"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10"
          onClick={(e) => {
            e.preventDefault()
            void window.qthera.system.openExternal({ url: 'https://support.qthera.demo' })
          }}
        >
          <HelpCircle className="h-[18px] w-[18px]" aria-hidden /> Help
        </a>
        <NavLink
          to="/settings"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/70 hover:bg-white/10"
        >
          <ShieldCheck className="h-[18px] w-[18px]" aria-hidden /> Privacy
        </NavLink>
        <div className="mt-2 flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-primary text-xs font-semibold">
            {user ? `${user.firstName[0]}${user.lastName[0]}` : '–'}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">
              {user ? `${user.title} ${user.firstName} ${user.lastName}` : 'Clinician'}
            </p>
            <p className="truncate text-xs text-white/60">{user ? labelFor(user.role) : ''}</p>
          </div>
          <button
            onClick={() => void signOut()}
            className="rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </div>
      </div>
    </aside>
  )
}
