import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Send, Search } from 'lucide-react'
import { useConversations, useCreateNote, useMessages, useNotes, useSendMessage } from '../../hooks/queries'
import { PageHeader, PatientAvatar, StatusPill } from '../../components/common/primitives'
import { EmptyState, LoadingSkeleton } from '../../components/feedback/states'
import { useToast } from '../../components/common/toast'
import { useAuthStore } from '../../stores/auth-store'
import { api } from '../../services/client'
import { MESSAGING_DISCLAIMER } from '@shared/constants'
import { NOTE_VISIBILITIES, labelFor } from '@shared/domain/enums'
import { formatDateTime } from '@shared/utilities/format'
import type { NoteVisibility } from '@shared/domain/enums'

export function MessagesPage() {
  const can = useAuthStore((s) => s.can)
  const qc = useQueryClient()
  const { data: conversations, isLoading } = useConversations()
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const selected = conversations?.find((c) => c.id === selectedId) ?? null
  const filtered = useMemo(
    () => (conversations ?? []).filter((c) => c.patientName.toLowerCase().includes(search.toLowerCase())),
    [conversations, search]
  )

  useEffect(() => {
    if (!selectedId && filtered.length > 0) setSelectedId(filtered[0].id)
  }, [filtered, selectedId])

  useEffect(() => {
    if (!selectedId) return
    void api()
      .messages.markRead({ conversationId: selectedId })
      .then(() => qc.invalidateQueries({ queryKey: ['conversations'] }))
  }, [selectedId, qc])

  if (!can('message_patients')) {
    return (
      <div>
        <PageHeader title="Messages & Notes" />
        <EmptyState title="Permission required" description="You do not have permission to message patients." />
      </div>
    )
  }

  return (
    <div>
      <PageHeader title="Messages & Notes" subtitle="Communicate securely with patients and keep session notes." />
      <div className="grid gap-4 lg:grid-cols-[300px_1fr_320px]">
        {/* Left: conversations */}
        <div className="qt-card flex max-h-[70vh] flex-col overflow-hidden">
          <div className="border-b border-line p-3">
            <div className="flex items-center gap-2 rounded-lg border border-line px-2 py-1.5">
              <Search className="h-4 w-4 text-ink-muted" aria-hidden />
              <input
                className="w-full border-0 bg-transparent text-sm outline-none"
                placeholder="Search patients…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search conversations"
              />
            </div>
          </div>
          <ul className="flex-1 overflow-y-auto">
            {isLoading && (
              <li className="p-3">
                <LoadingSkeleton rows={4} />
              </li>
            )}
            {filtered.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => setSelectedId(c.id)}
                  className={`flex w-full items-center gap-3 border-b border-line px-3 py-3 text-left hover:bg-brand-lavender-light ${
                    selectedId === c.id ? 'bg-brand-lavender-light' : ''
                  }`}
                >
                  <PatientAvatar initials={c.patientInitials} id={c.patientId} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink-heading">{c.patientName}</p>
                    <p className="truncate text-xs text-ink-muted">{c.lastMessagePreview || '—'}</p>
                  </div>
                  {c.unreadCount > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-primary px-1 text-xs font-semibold text-white">
                      {c.unreadCount}
                    </span>
                  )}
                </button>
              </li>
            ))}
            {!isLoading && filtered.length === 0 && (
              <li className="p-4 text-sm text-ink-muted">No conversations.</li>
            )}
          </ul>
        </div>

        {/* Center: thread */}
        {selected ? (
          <ConversationPanel conversationId={selected.id} patientId={selected.patientId} patientName={selected.patientName} treatmentFocus={selected.treatmentFocus} />
        ) : (
          <div className="qt-card flex items-center justify-center">
            <EmptyState title="Select a conversation" description="Choose a patient to view messages." />
          </div>
        )}

        {/* Right: notes */}
        {selected ? <NotesPanel patientId={selected.patientId} /> : <div className="qt-card" />}
      </div>
      <p className="mt-3 text-xs text-ink-muted">{MESSAGING_DISCLAIMER}</p>
    </div>
  )
}

function ConversationPanel({
  conversationId,
  patientId,
  patientName,
  treatmentFocus
}: {
  conversationId: string
  patientId: string
  patientName: string
  treatmentFocus: string
}) {
  const { data: messages } = useMessages(conversationId)
  const sendMessage = useSendMessage()
  const { notify } = useToast()
  const [body, setBody] = useState('')

  const send = async () => {
    if (!body.trim()) return
    try {
      await sendMessage.mutateAsync({ conversationId, body: body.trim(), linkedSessionId: null, linkedExerciseId: null })
      setBody('')
    } catch (e) {
      notify('error', 'Message failed to send', (e as Error).message)
    }
  }

  return (
    <div className="qt-card flex max-h-[70vh] flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-line p-3">
        <div>
          <p className="font-semibold text-ink-heading">{patientName}</p>
          <p className="text-xs text-ink-muted">{treatmentFocus}</p>
        </div>
        <Link to={`/patients/${patientId}`} className="qt-btn-secondary px-3 py-1.5 text-xs">
          View profile
        </Link>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {(messages ?? []).map((m) => (
          <div key={m.id} className={`flex ${m.isFromClinician ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${
                m.isFromClinician ? 'bg-brand-lavender text-ink' : 'border border-line bg-white text-ink'
              }`}
            >
              {m.body}
              <p className="mt-1 text-[10px] text-ink-muted">{formatDateTime(m.createdAt)}</p>
            </div>
          </div>
        ))}
        {(messages ?? []).length === 0 && <p className="text-sm text-ink-muted">No messages yet.</p>}
      </div>
      <div className="border-t border-line p-3">
        <div className="flex items-end gap-2">
          <textarea
            className="qt-input min-h-11 flex-1"
            placeholder="Type a message…"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            aria-label="Message body"
          />
          <button className="qt-btn-primary" onClick={send} disabled={sendMessage.isPending || !body.trim()}>
            <Send className="h-4 w-4" aria-hidden /> Send
          </button>
        </div>
      </div>
    </div>
  )
}

function NotesPanel({ patientId }: { patientId: string }) {
  const { data: notes } = useNotes(patientId)
  const createNote = useCreateNote()
  const can = useAuthStore((s) => s.can)
  const { notify } = useToast()
  const [content, setContent] = useState('')
  const [visibility, setVisibility] = useState<NoteVisibility>('clinical_team_only')

  const add = async () => {
    if (!content.trim()) return
    try {
      await createNote.mutateAsync({
        patientId,
        sessionId: null,
        exerciseId: null,
        noteType: 'session_review',
        content: content.trim(),
        visibility,
        anchorElapsedSeconds: null
      })
      setContent('')
      notify('success', 'Note added')
    } catch (e) {
      notify('error', 'Could not add note', (e as Error).message)
    }
  }

  return (
    <div className="qt-card flex max-h-[70vh] flex-col overflow-hidden">
      <div className="border-b border-line p-3">
        <h3 className="text-sm font-semibold text-ink-heading">Session notes</h3>
      </div>
      <ul className="flex-1 space-y-2 overflow-y-auto p-3">
        {(notes ?? []).map((n) => (
          <li key={n.id} className="rounded-lg bg-brand-lavender-light p-2 text-sm">
            {n.content}
            <p className="mt-1 flex items-center gap-2 text-xs text-ink-muted">
              {n.authorName} <StatusPill status={n.visibility} />
            </p>
          </li>
        ))}
        {(notes ?? []).length === 0 && <li className="text-sm text-ink-muted">No notes yet.</li>}
      </ul>
      {can('add_notes') && (
        <div className="space-y-2 border-t border-line p-3">
          <textarea
            className="qt-input min-h-16"
            placeholder="Add a note…"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            aria-label="Note content"
          />
          <select
            className="qt-input"
            value={visibility}
            onChange={(e) => setVisibility(e.target.value as NoteVisibility)}
            aria-label="Note visibility"
          >
            {NOTE_VISIBILITIES.map((v) => (
              <option key={v} value={v}>
                {labelFor(v)}
              </option>
            ))}
          </select>
          <button className="qt-btn-primary w-full" onClick={add} disabled={createNote.isPending}>
            Add note
          </button>
        </div>
      )}
    </div>
  )
}
