import { contextBridge, ipcRenderer } from 'electron'
import { CHANNELS } from '@shared/ipc/channels'
import type { QTheraApi } from '@shared/ipc/api'

// Thin, explicit, allowlisted bridge. Every method maps to exactly one known
// channel. There is no generic invoke(channel, payload) surface, and no Node
// or Electron API is exposed to the renderer.
const invoke = <T>(channel: string, payload?: unknown): Promise<T> =>
  ipcRenderer.invoke(channel, payload) as Promise<T>

const api: QTheraApi = {
  auth: {
    listOrganisations: () => invoke(CHANNELS.auth.listOrganisations),
    signIn: (input) => invoke(CHANNELS.auth.signIn, input),
    verifyTwoFactor: (input) => invoke(CHANNELS.auth.verifyTwoFactor, input),
    signOut: () => invoke(CHANNELS.auth.signOut),
    getSession: () => invoke(CHANNELS.auth.getSession),
    requestPasswordReset: (input) => invoke(CHANNELS.auth.requestPasswordReset, input)
  },
  patients: {
    list: (filters) => invoke(CHANNELS.patients.list, filters),
    getById: (id) => invoke(CHANNELS.patients.getById, { id }),
    create: (input) => invoke(CHANNELS.patients.create, input),
    update: (input) => invoke(CHANNELS.patients.update, input)
  },
  plans: {
    getForPatient: (patientId) => invoke(CHANNELS.plans.getForPatient, { patientId }),
    updateHierarchy: (input) => invoke(CHANNELS.plans.updateHierarchy, input)
  },
  exercises: {
    listForPatient: (patientId) => invoke(CHANNELS.exercises.listForPatient, { patientId }),
    getById: (id) => invoke(CHANNELS.exercises.getById, { id }),
    create: (input) => invoke(CHANNELS.exercises.create, input),
    assign: (input) => invoke(CHANNELS.exercises.assign, input),
    pause: (input) => invoke(CHANNELS.exercises.pause, input)
  },
  sessions: {
    list: (filters) => invoke(CHANNELS.sessions.list, filters),
    getById: (id) => invoke(CHANNELS.sessions.getById, { id }),
    getDetail: (id) => invoke(CHANNELS.sessions.getDetail, { id }),
    markReviewed: (input) => invoke(CHANNELS.sessions.markReviewed, input),
    addAnnotation: (input) => invoke(CHANNELS.sessions.addAnnotation, input),
    compare: (input) => invoke(CHANNELS.sessions.compare, input)
  },
  reviewQueue: {
    list: (filters) => invoke(CHANNELS.reviewQueue.list, filters)
  },
  analytics: {
    forPatient: (patientId) => invoke(CHANNELS.analytics.forPatient, { patientId }),
    overview: () => invoke(CHANNELS.analytics.overview)
  },
  notes: {
    create: (input) => invoke(CHANNELS.notes.create, input),
    update: (input) => invoke(CHANNELS.notes.update, input),
    listForPatient: (patientId) => invoke(CHANNELS.notes.listForPatient, { patientId })
  },
  messages: {
    listConversations: () => invoke(CHANNELS.messages.listConversations),
    list: (conversationId) => invoke(CHANNELS.messages.list, { conversationId }),
    send: (input) => invoke(CHANNELS.messages.send, input),
    markRead: (input) => invoke(CHANNELS.messages.markRead, input)
  },
  resources: {
    list: (filters) => invoke(CHANNELS.resources.list, filters),
    importFile: (input) => invoke(CHANNELS.resources.importFile, input),
    assign: (input) => invoke(CHANNELS.resources.assign, input)
  },
  reports: {
    generatePreview: (input) => invoke(CHANNELS.reports.generatePreview, input),
    exportPdf: (input) => invoke(CHANNELS.reports.exportPdf, input)
  },
  notifications: {
    list: (input) => invoke(CHANNELS.notifications.list, input),
    markRead: (input) => invoke(CHANNELS.notifications.markRead, input),
    markAllRead: () => invoke(CHANNELS.notifications.markAllRead)
  },
  team: {
    list: () => invoke(CHANNELS.team.list),
    updateRole: (input) => invoke(CHANNELS.team.updateRole, input),
    setActive: (input) => invoke(CHANNELS.team.setActive, input)
  },
  settings: {
    get: () => invoke(CHANNELS.settings.get),
    update: (input) => invoke(CHANNELS.settings.update, input)
  },
  audit: {
    list: (filters) => invoke(CHANNELS.audit.list, filters)
  },
  search: {
    global: (input) => invoke(CHANNELS.search.global, input)
  },
  system: {
    openExternal: (input) => invoke(CHANNELS.system.openExternal, input)
  }
}

// A minimal, read-only menu event subscription surface (main → renderer only).
const menuBridge = {
  onNavigate: (cb: (route: string) => void) => {
    const listener = (_e: unknown, route: string) => cb(route)
    ipcRenderer.on('menu:navigate', listener)
    return () => ipcRenderer.removeListener('menu:navigate', listener)
  },
  onAction: (cb: (action: string) => void) => {
    const listener = (_e: unknown, action: string) => cb(action)
    ipcRenderer.on('menu:action', listener)
    return () => ipcRenderer.removeListener('menu:action', listener)
  }
}

contextBridge.exposeInMainWorld('qthera', api)
contextBridge.exposeInMainWorld('qtheraMenu', menuBridge)
