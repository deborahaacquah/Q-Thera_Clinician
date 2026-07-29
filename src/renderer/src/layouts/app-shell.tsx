import { useEffect, useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { Sidebar } from '../components/navigation/sidebar'
import { TopBar } from '../components/navigation/topbar'
import { SearchCommand } from '../components/navigation/search-command'
import { useQueryClient } from '@tanstack/react-query'

export function AppShell() {
  const [searchOpen, setSearchOpen] = useState(false)
  const navigate = useNavigate()
  const qc = useQueryClient()

  // Ctrl+K global search.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Application-menu events (main → renderer).
  useEffect(() => {
    const offNav = window.qtheraMenu.onNavigate((route) => navigate(route))
    const offAction = window.qtheraMenu.onAction((action) => {
      if (action === 'search') setSearchOpen(true)
      if (action === 'refresh') qc.invalidateQueries()
    })
    return () => {
      offNav()
      offAction()
    }
  }, [navigate, qc])

  return (
    <div className="flex h-screen overflow-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:shadow"
      >
        Skip to main content
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onOpenSearch={() => setSearchOpen(true)} />
        <main id="main-content" className="flex-1 overflow-y-auto bg-surface-canvas p-6" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
      <SearchCommand open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  )
}
