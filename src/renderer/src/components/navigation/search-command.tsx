import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { AccessibleModal } from '../common/modal'
import { api, unwrap } from '../../services/client'
import type { GlobalSearchResults } from '@shared/ipc/api'

// Ctrl+K global search. Groups results by type. Message *content* is never
// shown here (the main process omits it), only patient/session/exercise labels.
export function SearchCommand({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<GlobalSearchResults | null>(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (!open) {
      setQuery('')
      setResults(null)
      return
    }
  }, [open])

  useEffect(() => {
    if (query.trim().length < 1) {
      setResults(null)
      return
    }
    let active = true
    setLoading(true)
    const t = setTimeout(async () => {
      try {
        const r = await unwrap(api().search.global({ query: query.trim() }))
        if (active) setResults(r)
      } catch {
        if (active) setResults(null)
      } finally {
        if (active) setLoading(false)
      }
    }, 180)
    return () => {
      active = false
      clearTimeout(t)
    }
  }, [query])

  const go = (path: string) => {
    onOpenChange(false)
    navigate(path)
  }

  const groups: Array<{ label: string; items: Array<{ id: string; label: string; sublabel: string; path: string }> }> =
    results
      ? [
          { label: 'Patients', items: results.patients.map((p) => ({ ...p, path: `/patients/${p.id}` })) },
          {
            label: 'Sessions',
            items: results.sessions.map((s) => ({ ...s, path: `/sessions/${s.id}` }))
          },
          {
            label: 'Exercises',
            items: results.exercises.map((e) => ({ ...e, path: `/patients/${e.patientId}/exposure-plan` }))
          },
          { label: 'Resources', items: results.resources.map((r) => ({ ...r, path: '/resources' })) }
        ].filter((g) => g.items.length > 0)
      : []

  return (
    <AccessibleModal open={open} onOpenChange={onOpenChange} title="Search" size="lg">
      <div className="flex items-center gap-2 rounded-lg border border-line px-3 py-2">
        <Search className="h-4 w-4 text-ink-muted" aria-hidden />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search patients, sessions, exercises, resources…"
          className="w-full border-0 bg-transparent text-sm outline-none"
          aria-label="Search query"
        />
      </div>
      <div className="mt-4 max-h-80 overflow-y-auto">
        {loading && <p className="px-2 py-3 text-sm text-ink-muted">Searching…</p>}
        {!loading && query && groups.length === 0 && (
          <p className="px-2 py-6 text-center text-sm text-ink-muted">No results for “{query}”.</p>
        )}
        {groups.map((group) => (
          <div key={group.label} className="mb-3">
            <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">
              {group.label}
            </p>
            <ul>
              {group.items.map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => go(item.path)}
                    className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left hover:bg-brand-lavender-light"
                  >
                    <span className="text-sm font-medium text-ink-heading">{item.label}</span>
                    <span className="text-xs text-ink-muted">{item.sublabel}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </AccessibleModal>
  )
}
