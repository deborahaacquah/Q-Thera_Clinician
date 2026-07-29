import fs from 'fs'
import path from 'path'
import type { BrowserWindow } from 'electron'

export interface WindowState {
  width: number
  height: number
  x?: number
  y?: number
  maximized: boolean
}

const DEFAULT_STATE: WindowState = { width: 1440, height: 960, maximized: false }

export class WindowStateStore {
  private file: string
  constructor(userDataDir: string) {
    this.file = path.join(userDataDir, 'window-state.json')
  }

  load(): WindowState {
    try {
      const raw = fs.readFileSync(this.file, 'utf-8')
      return { ...DEFAULT_STATE, ...(JSON.parse(raw) as Partial<WindowState>) }
    } catch {
      return { ...DEFAULT_STATE }
    }
  }

  save(win: BrowserWindow): void {
    try {
      const maximized = win.isMaximized()
      const bounds = win.getNormalBounds()
      const state: WindowState = {
        width: bounds.width,
        height: bounds.height,
        x: bounds.x,
        y: bounds.y,
        maximized
      }
      fs.writeFileSync(this.file, JSON.stringify(state))
    } catch {
      // Non-fatal — window state is a convenience only.
    }
  }
}
