// Allowlisted IPC channel names. The preload only ever wires these exact
// strings; the main process only ever registers these exact strings. There is
// no generic `invoke(channel, payload)` surface.

export const CHANNELS = {
  auth: {
    listOrganisations: 'auth:listOrganisations',
    signIn: 'auth:signIn',
    verifyTwoFactor: 'auth:verifyTwoFactor',
    signOut: 'auth:signOut',
    getSession: 'auth:getSession',
    requestPasswordReset: 'auth:requestPasswordReset'
  },
  patients: {
    list: 'patients:list',
    getById: 'patients:getById',
    create: 'patients:create',
    update: 'patients:update'
  },
  plans: {
    getForPatient: 'plans:getForPatient',
    updateHierarchy: 'plans:updateHierarchy'
  },
  exercises: {
    listForPatient: 'exercises:listForPatient',
    getById: 'exercises:getById',
    create: 'exercises:create',
    assign: 'exercises:assign',
    pause: 'exercises:pause'
  },
  sessions: {
    list: 'sessions:list',
    getById: 'sessions:getById',
    getDetail: 'sessions:getDetail',
    markReviewed: 'sessions:markReviewed',
    addAnnotation: 'sessions:addAnnotation',
    compare: 'sessions:compare'
  },
  reviewQueue: {
    list: 'reviewQueue:list'
  },
  analytics: {
    forPatient: 'analytics:forPatient',
    overview: 'analytics:overview'
  },
  notes: {
    create: 'notes:create',
    update: 'notes:update',
    listForPatient: 'notes:listForPatient'
  },
  messages: {
    listConversations: 'messages:listConversations',
    list: 'messages:list',
    send: 'messages:send',
    markRead: 'messages:markRead'
  },
  resources: {
    list: 'resources:list',
    importFile: 'resources:importFile',
    assign: 'resources:assign'
  },
  reports: {
    generatePreview: 'reports:generatePreview',
    exportPdf: 'reports:exportPdf'
  },
  notifications: {
    list: 'notifications:list',
    markRead: 'notifications:markRead',
    markAllRead: 'notifications:markAllRead'
  },
  team: {
    list: 'team:list',
    updateRole: 'team:updateRole',
    setActive: 'team:setActive'
  },
  settings: {
    get: 'settings:get',
    update: 'settings:update'
  },
  audit: {
    list: 'audit:list'
  },
  search: {
    global: 'search:global'
  },
  system: {
    openExternal: 'system:openExternal'
  }
} as const

export type ChannelGroup = keyof typeof CHANNELS
