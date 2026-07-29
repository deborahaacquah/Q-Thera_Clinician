import { create } from 'zustand'
import type { ApplicationSettings } from '@shared/domain/models'
import { api, unwrap } from '../services/client'

interface SettingsState {
  settings: ApplicationSettings | null
  load: () => Promise<void>
  update: (patch: Partial<ApplicationSettings>) => Promise<void>
}

// Applies visual settings (density, text scale, contrast, motion) to <html>.
export function applySettingsToDom(settings: ApplicationSettings): void {
  const root = document.documentElement
  root.dataset.density = settings.interfaceDensity
  root.dataset.contrast = settings.highContrast ? 'high' : 'normal'
  root.dataset.motion = settings.reducedMotion ? 'reduced' : 'full'
  root.style.setProperty('--qt-text-scale', String(settings.textScale))
}

export const useSettingsStore = create<SettingsState>((set) => ({
  settings: null,
  load: async () => {
    const settings = await unwrap(api().settings.get())
    applySettingsToDom(settings)
    set({ settings })
  },
  update: async (patch) => {
    const updated = await unwrap(api().settings.update(patch))
    applySettingsToDom(updated)
    set({ settings: updated })
  }
}))
