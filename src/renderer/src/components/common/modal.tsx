import type { ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'

// Accessible modal: focus trapping, Escape-to-close and labelling are provided
// by Radix Dialog. Content scrolls internally on small viewports.
export function AccessibleModal({
  open,
  onOpenChange,
  title,
  description,
  children,
  size = 'md'
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
}) {
  const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-indigo-nav/40 backdrop-blur-sm" />
        <Dialog.Content
          className={`fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[92vw] ${widths[size]} -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-card border border-line bg-surface-card p-6 shadow-raised`}
        >
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-lg font-semibold text-ink-heading">{title}</Dialog.Title>
              {description && (
                <Dialog.Description className="mt-1 text-sm text-ink-secondary">{description}</Dialog.Description>
              )}
            </div>
            <Dialog.Close className="qt-btn-ghost -mr-2 -mt-2 p-2" aria-label="Close dialog">
              <X className="h-5 w-5" aria-hidden />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function ConfirmationDialog({
  open,
  onOpenChange,
  title,
  message,
  confirmLabel = 'Confirm',
  destructive = false,
  onConfirm
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  message: string
  confirmLabel?: string
  destructive?: boolean
  onConfirm: () => void
}) {
  return (
    <AccessibleModal open={open} onOpenChange={onOpenChange} title={title} size="sm">
      <p className="text-sm text-ink-secondary">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button className="qt-btn-secondary" onClick={() => onOpenChange(false)}>
          Cancel
        </button>
        <button
          className={destructive ? 'qt-btn bg-clinical-danger text-white hover:opacity-90' : 'qt-btn-primary'}
          onClick={() => {
            onConfirm()
            onOpenChange(false)
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </AccessibleModal>
  )
}
