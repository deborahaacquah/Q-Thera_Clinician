import { shell, type BrowserWindow, type Session } from 'electron'
import { logger } from '../logging/logger'

// Only these external origins may be opened via the validated openExternal
// handler. Everything else is refused.
const ALLOWED_EXTERNAL = ['https://qthera.demo', 'https://support.qthera.demo']

export function isAllowedExternal(url: string): boolean {
  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'mailto:') return false
    if (parsed.protocol === 'mailto:') return true
    return ALLOWED_EXTERNAL.some((base) => url.startsWith(base))
  } catch {
    return false
  }
}

export async function openExternalSafely(url: string): Promise<boolean> {
  if (!isAllowedExternal(url)) {
    logger.warn('security.external_blocked', { url })
    return false
  }
  await shell.openExternal(url)
  return true
}

// Locks a window down: blocks in-page navigation away from the app and refuses
// all window.open / target=_blank popups.
export function hardenWindow(win: BrowserWindow, devServerUrl: string | undefined): void {
  win.webContents.on('will-navigate', (event, url) => {
    const isDev = devServerUrl && url.startsWith(devServerUrl)
    const isApp = url.startsWith('file://')
    if (!isDev && !isApp) {
      event.preventDefault()
      logger.warn('security.navigation_blocked', { url })
    }
  })
  win.webContents.setWindowOpenHandler(({ url }) => {
    // Never open arbitrary windows. Route allowed external URLs to the OS.
    void openExternalSafely(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-attach-webview', (event) => {
    event.preventDefault()
  })
}

// Applies a strict Content-Security-Policy response header. In dev we relax it
// just enough for Vite's HMR websocket + inline styles.
export function applyCsp(session: Session, isDev: boolean): void {
  const csp = isDev
    ? "default-src 'self' 'unsafe-inline' data: blob: ws: http://localhost:*; img-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' http://localhost:*"
    : "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
  session.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [csp]
      }
    })
  })
}
