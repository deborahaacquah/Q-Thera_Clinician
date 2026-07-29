import type { QTheraApi } from '@shared/ipc/api'

export interface QTheraMenuBridge {
  onNavigate(cb: (route: string) => void): () => void
  onAction(cb: (action: string) => void): () => void
}

declare global {
  interface Window {
    qthera: QTheraApi
    qtheraMenu: QTheraMenuBridge
  }
}

export {}
