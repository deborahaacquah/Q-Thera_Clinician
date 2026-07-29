import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import * as Toast from '@radix-ui/react-toast'
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react'

type ToastKind = 'success' | 'error' | 'info'
interface ToastItem {
  id: number
  kind: ToastKind
  title: string
  description?: string
}

interface ToastContextValue {
  notify: (kind: ToastKind, title: string, description?: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}

const ICONS: Record<ToastKind, ReactNode> = {
  success: <CheckCircle2 className="h-5 w-5 text-clinical-green" aria-hidden />,
  error: <AlertTriangle className="h-5 w-5 text-clinical-terracotta" aria-hidden />,
  info: <Info className="h-5 w-5 text-clinical-blue" aria-hidden />
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const notify = useCallback((kind: ToastKind, title: string, description?: string) => {
    setItems((prev) => [...prev, { id: Date.now() + Math.random(), kind, title, description }])
  }, [])
  const value = useMemo(() => ({ notify }), [notify])

  return (
    <ToastContext.Provider value={value}>
      <Toast.Provider swipeDirection="right" duration={5000}>
        {children}
        {items.map((item) => (
          <Toast.Root
            key={item.id}
            className="qt-card flex items-start gap-3 p-4 data-[state=open]:animate-in"
            onOpenChange={(open) => {
              if (!open) setItems((prev) => prev.filter((i) => i.id !== item.id))
            }}
          >
            {ICONS[item.kind]}
            <div className="min-w-0">
              <Toast.Title className="text-sm font-semibold text-ink-heading">{item.title}</Toast.Title>
              {item.description && (
                <Toast.Description className="mt-0.5 text-xs text-ink-secondary">
                  {item.description}
                </Toast.Description>
              )}
            </div>
          </Toast.Root>
        ))}
        <Toast.Viewport className="fixed bottom-4 right-4 z-[100] flex w-96 max-w-[92vw] flex-col gap-2 outline-none" />
      </Toast.Provider>
    </ToastContext.Provider>
  )
}
