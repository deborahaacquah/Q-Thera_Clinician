import { BrowserWindow, dialog, ipcMain, type IpcMainInvokeEvent } from 'electron'
import fs from 'fs'
import path from 'path'
import { z } from 'zod'
import type { AppContext } from '../services/app-context'
import { CHANNELS } from '@shared/ipc/channels'
import { ERROR_CODES, err, ok, type IpcResult } from '@shared/ipc/result'
import type { Permission } from '@shared/domain/permissions'
import { roleHasPermission } from '@shared/domain/permissions'
import * as auth from '../services/auth-service'
import { buildReportPreview, reportToHtml } from '../reports/report-service'
import { logger } from '../logging/logger'
import * as schemas from '@shared/validation/schemas'

type Handler<I, O> = (input: I, ctx: AppContext, event: IpcMainInvokeEvent) => O | Promise<O>

interface Options<I> {
  // Third type arg (Input) is `unknown` so `I` binds to the schema's OUTPUT
  // type — i.e. with Zod `.default()` values applied and required.
  schema?: z.ZodType<I, z.ZodTypeDef, unknown>
  permission?: Permission
  requireAuth?: boolean
}

let appContext: AppContext

export function registerIpcHandlers(ctx: AppContext, resourcesDir: string): void {
  appContext = ctx

  function handle<I, O>(channel: string, options: Options<I>, fn: Handler<I, O>): void {
    ipcMain.handle(channel, async (event, rawInput): Promise<IpcResult<O>> => {
      try {
        // Auth gate (all channels except the auth namespace require a session).
        const requireAuth = options.requireAuth ?? true
        if (requireAuth) {
          const session = auth.getSession(appContext)
          if (!session) return err(ERROR_CODES.UNAUTHENTICATED, 'Your session has expired. Please sign in again.', false)
          // Permission gate (the real security boundary — not just UI hiding).
          if (options.permission && !roleHasPermission(session.user.role, options.permission)) {
            appContext.repos.admin.addAudit(session.user.id, `denied.${channel}`, 'ipc', null, 'denied', {
              permission: options.permission
            })
            return err(ERROR_CODES.FORBIDDEN, 'You do not have permission to perform this action.', false)
          }
        }
        // Payload validation.
        let input = rawInput as I
        if (options.schema) {
          const parsed = options.schema.safeParse(rawInput)
          if (!parsed.success) {
            return err(
              ERROR_CODES.VALIDATION,
              parsed.error.errors[0]?.message ?? 'Invalid request.',
              true,
              parsed.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ')
            )
          }
          input = parsed.data
        }
        const result = await fn(input, appContext, event)
        return ok(result)
      } catch (error) {
        logger.error('ipc.handler_error', { channel, message: (error as Error).message })
        return err(ERROR_CODES.INTERNAL, 'An unexpected error occurred.', true, (error as Error).message)
      }
    })
  }

  const currentUserId = () => auth.getSession(appContext)?.user.id ?? 'unknown'

  /* ------------------------------ auth ------------------------------ */
  handle(CHANNELS.auth.listOrganisations, { requireAuth: false }, () => auth.listOrganisations(appContext))
  handle(CHANNELS.auth.signIn, { requireAuth: false, schema: schemas.credentialsSchema }, (input) =>
    auth.signIn(appContext, input)
  )
  handle(CHANNELS.auth.verifyTwoFactor, { requireAuth: false, schema: schemas.twoFactorSchema }, (input) =>
    auth.verifyTwoFactor(appContext, input)
  )
  handle(CHANNELS.auth.signOut, { requireAuth: false }, () => {
    auth.signOut(appContext)
    return { signedOut: true as const }
  })
  handle(CHANNELS.auth.getSession, { requireAuth: false }, () => auth.getSession(appContext))
  handle(
    CHANNELS.auth.requestPasswordReset,
    { requireAuth: false, schema: schemas.passwordResetRequestSchema },
    () => ({ requested: true as const })
  )

  /* ---------------------------- patients ---------------------------- */
  handle(CHANNELS.patients.list, { schema: schemas.patientFiltersSchema, permission: 'view_patients' }, (input) => {
    const { items, total } = appContext.repos.patients.list(input)
    return { items, meta: { total, page: input.page, pageSize: input.pageSize } }
  })
  handle(CHANNELS.patients.getById, { schema: schemas.idOnlySchema, permission: 'view_patients' }, (input) => {
    const patient = appContext.repos.patients.getById(input.id)
    appContext.repos.admin.addAudit(currentUserId(), 'patient.view', 'patient', input.id, 'success')
    if (!patient) throw notFound('Patient not found.')
    return patient
  })
  handle(CHANNELS.patients.create, { schema: schemas.createPatientSchema, permission: 'assign_exercises' }, (input) => {
    const patient = appContext.repos.patients.create(input)
    appContext.repos.admin.addAudit(currentUserId(), 'patient.create', 'patient', patient.id, 'success')
    return patient
  })
  handle(CHANNELS.patients.update, { schema: schemas.updatePatientSchema, permission: 'assign_exercises' }, (input) => {
    const patient = appContext.repos.patients.update(input)
    if (!patient) throw notFound('Patient not found.')
    appContext.repos.admin.addAudit(currentUserId(), 'patient.update', 'patient', patient.id, 'success')
    return patient
  })

  /* ------------------------------ plans ----------------------------- */
  handle(CHANNELS.plans.getForPatient, { schema: schemas.patientIdSchema, permission: 'view_patients' }, (input) => ({
    plan: appContext.repos.exercises.getPlanForPatient(input.patientId),
    exercises: appContext.repos.exercises.listExercisesForPatient(input.patientId)
  }))
  handle(
    CHANNELS.plans.updateHierarchy,
    { schema: schemas.updateHierarchySchema, permission: 'assign_exercises' },
    (input) => {
      const result = appContext.repos.exercises.updateHierarchy(input)
      appContext.repos.admin.addAudit(currentUserId(), 'plan.update_hierarchy', 'plan', input.planId, 'success')
      return result
    }
  )

  /* ---------------------------- exercises --------------------------- */
  handle(CHANNELS.exercises.listForPatient, { schema: schemas.patientIdSchema, permission: 'view_patients' }, (input) =>
    appContext.repos.exercises.listExercisesForPatient(input.patientId)
  )
  handle(CHANNELS.exercises.getById, { schema: schemas.idOnlySchema, permission: 'view_patients' }, (input) => {
    const ex = appContext.repos.exercises.getExerciseById(input.id)
    if (!ex) throw notFound('Exercise not found.')
    return ex
  })
  handle(CHANNELS.exercises.create, { schema: schemas.createExerciseSchema, permission: 'assign_exercises' }, (input) => {
    const ex = appContext.repos.exercises.createExercise(input, currentUserId())
    appContext.repos.admin.addAudit(currentUserId(), input.assignNow ? 'exercise.assign' : 'exercise.create_draft', 'exercise', ex.id, 'success')
    return ex
  })
  handle(CHANNELS.exercises.assign, { schema: schemas.assignExerciseSchema, permission: 'assign_exercises' }, (input) => {
    const ex = appContext.repos.exercises.assignExercise(input.exerciseId)
    if (!ex) throw notFound('Exercise not found.')
    appContext.repos.admin.addAudit(currentUserId(), 'exercise.assign', 'exercise', ex.id, 'success')
    return ex
  })
  handle(CHANNELS.exercises.pause, { schema: schemas.pauseExerciseSchema, permission: 'assign_exercises' }, (input) => {
    const ex = appContext.repos.exercises.pauseExercise(input.exerciseId)
    if (!ex) throw notFound('Exercise not found.')
    return ex
  })

  /* ----------------------------- sessions --------------------------- */
  handle(CHANNELS.sessions.list, { schema: schemas.sessionFiltersSchema, permission: 'review_sessions' }, (input) => {
    const { items, total } = appContext.repos.sessions.list(input)
    return { items, meta: { total, page: input.page, pageSize: input.pageSize } }
  })
  handle(CHANNELS.sessions.getById, { schema: schemas.idOnlySchema, permission: 'review_sessions' }, (input) => {
    const s = appContext.repos.sessions.getById(input.id)
    if (!s) throw notFound('Session not found.')
    return s
  })
  handle(CHANNELS.sessions.getDetail, { schema: schemas.idOnlySchema, permission: 'review_sessions' }, (input) => {
    const detail = appContext.repos.sessions.getDetail(input.id)
    if (!detail) throw notFound('Session not found.')
    // Physiological data requires an extra permission — strip it if absent.
    const session = auth.getSession(appContext)
    if (session && !roleHasPermission(session.user.role, 'view_physiological_data')) {
      detail.physiological = []
    }
    appContext.repos.admin.addAudit(currentUserId(), 'session.open', 'session', input.id, 'success')
    return detail
  })
  handle(CHANNELS.sessions.markReviewed, { schema: schemas.markReviewedSchema, permission: 'review_sessions' }, (input) => {
    const s = appContext.repos.sessions.markReviewed(input, currentUserId())
    if (!s) throw notFound('Session not found.')
    appContext.repos.admin.addAudit(currentUserId(), 'session.mark_reviewed', 'session', input.sessionId, 'success')
    return s
  })
  handle(CHANNELS.sessions.addAnnotation, { schema: schemas.addAnnotationSchema, permission: 'add_notes' }, (input) => {
    const s = appContext.repos.sessions.getById(input.sessionId)
    if (!s) throw notFound('Session not found.')
    const note = appContext.repos.content.createNote(
      {
        patientId: s.patientId,
        sessionId: input.sessionId,
        exerciseId: s.exerciseId,
        noteType: 'session_review',
        content: input.content,
        visibility: input.visibility,
        anchorElapsedSeconds: input.anchorElapsedSeconds
      },
      currentUserId()
    )
    appContext.repos.admin.addAudit(currentUserId(), 'session.annotate', 'session', input.sessionId, 'success')
    return note
  })
  handle(CHANNELS.sessions.compare, { schema: schemas.compareSessionsSchema, permission: 'review_sessions' }, (input) => {
    const bundles = input.sessionIds
      .map((id) => appContext.repos.sessions.getDetail(id))
      .filter((b): b is NonNullable<typeof b> => b !== null)
    return bundles
  })

  /* --------------------------- review queue ------------------------- */
  handle(CHANNELS.reviewQueue.list, { schema: schemas.reviewQueueFiltersSchema, permission: 'review_sessions' }, (input) =>
    appContext.repos.query.reviewQueue(input)
  )

  /* ---------------------------- analytics --------------------------- */
  handle(CHANNELS.analytics.forPatient, { schema: schemas.patientIdSchema, permission: 'review_sessions' }, (input) =>
    appContext.repos.query.patientAnalytics(input.patientId)
  )
  handle(CHANNELS.analytics.overview, {}, () => appContext.repos.query.overview(currentUserId()))

  /* ------------------------------ notes ----------------------------- */
  handle(CHANNELS.notes.create, { schema: schemas.createNoteSchema, permission: 'add_notes' }, (input) => {
    const note = appContext.repos.content.createNote(input, currentUserId())
    appContext.repos.admin.addAudit(currentUserId(), 'note.create', 'note', note.id, 'success')
    return note
  })
  handle(CHANNELS.notes.update, { schema: schemas.updateNoteSchema, permission: 'add_notes' }, (input) => {
    const note = appContext.repos.content.updateNote(input)
    if (!note) throw notFound('Note not found.')
    return note
  })
  handle(CHANNELS.notes.listForPatient, { schema: schemas.patientIdSchema, permission: 'view_patients' }, (input) =>
    appContext.repos.content.listNotesForPatient(input.patientId)
  )

  /* ---------------------------- messages ---------------------------- */
  handle(CHANNELS.messages.listConversations, { permission: 'message_patients' }, () =>
    appContext.repos.content.listConversations()
  )
  handle(CHANNELS.messages.list, { schema: schemas.conversationIdSchema, permission: 'message_patients' }, (input) =>
    appContext.repos.content.listMessages(input.conversationId)
  )
  handle(CHANNELS.messages.send, { schema: schemas.sendMessageSchema, permission: 'message_patients' }, (input) => {
    const msg = appContext.repos.content.sendMessage(input, currentUserId())
    appContext.repos.admin.addAudit(currentUserId(), 'message.send', 'conversation', input.conversationId, 'success')
    return msg
  })
  handle(CHANNELS.messages.markRead, { schema: schemas.conversationIdSchema, permission: 'message_patients' }, (input) => {
    appContext.repos.content.markConversationRead(input.conversationId)
    return { conversationId: input.conversationId }
  })

  /* ---------------------------- resources --------------------------- */
  handle(CHANNELS.resources.list, { schema: schemas.resourceFiltersSchema }, (input) =>
    appContext.repos.content.listResources(input)
  )
  handle(
    CHANNELS.resources.importFile,
    { schema: schemas.importResourceSchema, permission: 'manage_resources' },
    async (input, _ctx, event) => {
      const parent = BrowserWindow.fromWebContents(event.sender) ?? undefined
      const picked = await dialog.showOpenDialog(parent!, {
        title: 'Import resource file',
        properties: ['openFile'],
        filters: [{ name: 'Documents', extensions: ['pdf', 'xlsx', 'docx', 'txt', 'md'] }]
      })
      if (picked.canceled || picked.filePaths.length === 0) {
        throw new Error('Import cancelled.')
      }
      const sourcePath = picked.filePaths[0]
      const stat = fs.statSync(sourcePath)
      if (stat.size > 25 * 1024 * 1024) throw new Error('File exceeds the 25 MB limit.')
      const ext = path.extname(sourcePath).replace('.', '').toUpperCase() || 'FILE'
      const managedDir = path.join(resourcesDir, 'imported')
      fs.mkdirSync(managedDir, { recursive: true })
      const managedName = `${Date.now()}-${path.basename(sourcePath)}`
      const managedPath = path.join(managedDir, managedName)
      fs.copyFileSync(sourcePath, managedPath)
      const resource = appContext.repos.content.importResource(input, `imported/${managedName}`, ext)
      appContext.repos.admin.addAudit(currentUserId(), 'resource.import', 'resource', resource.id, 'success')
      return resource
    }
  )
  handle(CHANNELS.resources.assign, { schema: schemas.assignResourceSchema, permission: 'manage_resources' }, (input) => {
    appContext.repos.content.assignResource(input)
    appContext.repos.admin.addAudit(currentUserId(), 'resource.assign', 'resource', input.resourceId, 'success')
    return { assigned: true as const }
  })

  /* ----------------------------- reports ---------------------------- */
  handle(CHANNELS.reports.generatePreview, { schema: schemas.reportOptionsSchema, permission: 'export_reports' }, (input) =>
    buildReportPreview(appContext, input)
  )
  handle(
    CHANNELS.reports.exportPdf,
    { schema: schemas.reportOptionsSchema, permission: 'export_reports' },
    async (input, _ctx, event) => {
      const preview = buildReportPreview(appContext, input)
      const parent = BrowserWindow.fromWebContents(event.sender) ?? undefined
      const saveResult = await dialog.showSaveDialog(parent!, {
        title: 'Export report as PDF',
        defaultPath: `${preview.title.replace(/[^a-z0-9]+/gi, '-')}.pdf`,
        filters: [{ name: 'PDF', extensions: ['pdf'] }]
      })
      if (saveResult.canceled || !saveResult.filePath) {
        const report = appContext.repos.content.saveReport(
          input.type,
          preview.title,
          input.patientId,
          currentUserId(),
          input.rangeStart,
          input.rangeEnd,
          preview.containsSimulated,
          null
        )
        return { savedPath: null, cancelled: true, report }
      }
      const pdfBuffer = await renderPdf(reportToHtml(preview))
      fs.writeFileSync(saveResult.filePath, pdfBuffer)
      const report = appContext.repos.content.saveReport(
        input.type,
        preview.title,
        input.patientId,
        currentUserId(),
        input.rangeStart,
        input.rangeEnd,
        preview.containsSimulated,
        saveResult.filePath
      )
      appContext.repos.admin.addAudit(currentUserId(), 'report.export_pdf', 'report', report.id, 'success')
      return { savedPath: saveResult.filePath, cancelled: false, report }
    }
  )

  /* -------------------------- notifications ------------------------- */
  handle(CHANNELS.notifications.list, { schema: schemas.notificationFiltersSchema }, (input) =>
    appContext.repos.content.listNotifications(currentUserId(), input.unreadOnly ?? false)
  )
  handle(CHANNELS.notifications.markRead, { schema: schemas.idOnlySchema }, (input) => {
    appContext.repos.content.markNotificationRead(input.id)
    return { id: input.id }
  })
  handle(CHANNELS.notifications.markAllRead, {}, () => ({
    updated: appContext.repos.content.markAllNotificationsRead(currentUserId())
  }))

  /* ------------------------------ team ------------------------------ */
  handle(CHANNELS.team.list, { permission: 'view_patients' }, () => appContext.repos.admin.listTeam())
  handle(CHANNELS.team.updateRole, { schema: schemas.updateRoleSchema, permission: 'manage_team' }, (input) => {
    const member = appContext.repos.admin.updateRole(input.memberId, input.role)
    if (!member) throw notFound('Team member not found.')
    appContext.repos.admin.addAudit(currentUserId(), 'team.update_role', 'clinician', input.memberId, 'success', {
      role: input.role
    })
    return member
  })
  handle(CHANNELS.team.setActive, { schema: schemas.setActiveSchema, permission: 'manage_team' }, (input) => {
    const member = appContext.repos.admin.setActive(input.memberId, input.active)
    if (!member) throw notFound('Team member not found.')
    appContext.repos.admin.addAudit(
      currentUserId(),
      input.active ? 'team.activate' : 'team.deactivate',
      'clinician',
      input.memberId,
      'success'
    )
    return member
  })

  /* ---------------------------- settings ---------------------------- */
  handle(CHANNELS.settings.get, {}, () => appContext.repos.admin.getSettings())
  handle(CHANNELS.settings.update, { schema: schemas.settingsUpdateSchema, permission: 'change_settings' }, (input) => {
    const current = appContext.repos.admin.getSettings()
    const merged = { ...current, ...input }
    appContext.repos.admin.saveSettings(merged)
    appContext.repos.admin.addAudit(currentUserId(), 'settings.update', 'settings', null, 'success')
    return merged
  })

  /* ------------------------------ audit ----------------------------- */
  handle(CHANNELS.audit.list, { schema: schemas.auditFiltersSchema, permission: 'manage_team' }, (input) => {
    const { items, total } = appContext.repos.admin.listAudit(input)
    return { items, meta: { total, page: input.page, pageSize: input.pageSize } }
  })

  /* ------------------------------ search ---------------------------- */
  handle(CHANNELS.search.global, { schema: schemas.globalSearchSchema }, (input) => {
    const session = auth.getSession(appContext)
    const canSeeMessages = session ? roleHasPermission(session.user.role, 'message_patients') : false
    return appContext.repos.query.globalSearch(input.query, canSeeMessages)
  })

  /* ------------------------------ system ---------------------------- */
  handle(CHANNELS.system.openExternal, { schema: schemas.openExternalSchema }, async (input) => {
    const { openExternalSafely } = await import('../security/window-security')
    return { opened: await openExternalSafely(input.url) }
  })
}

function notFound(message: string): Error {
  const e = new Error(message)
  ;(e as Error & { code?: string }).code = ERROR_CODES.NOT_FOUND
  return e
}

// Renders HTML to a PDF buffer using an offscreen BrowserWindow's printToPDF.
async function renderPdf(html: string): Promise<Buffer> {
  const win = new BrowserWindow({
    show: false,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false }
  })
  try {
    await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`)
    const data = await win.webContents.printToPDF({ printBackground: true, pageSize: 'A4' })
    return data
  } finally {
    win.destroy()
  }
}
