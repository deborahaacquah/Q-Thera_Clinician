import type { Db } from '../database/db'
import type { OverviewSummary, PatientAnalytics } from '@shared/domain/models'
import type { GlobalSearchResults, ReviewQueueItem } from '@shared/ipc/api'
import type { ReviewQueueFilters } from '@shared/validation/schemas'
import { labelFor } from '@shared/domain/enums'
import { relativeTime } from '@shared/utilities/format'

// Read-only aggregate queries. Everything here is DESCRIPTIVE: no progress
// score, no ranking, no success/failure classification, no inference of
// psychiatric risk from SUDS or heart rate.
export class QueryRepository {
  constructor(private db: Db) {}

  /* --------------------------- overview --------------------------- */
  overview(_clinicianId: string): OverviewSummary {
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString()
    const activePatients =
      this.db.get<{ c: number }>("SELECT COUNT(*) AS c FROM patients WHERE status = 'active' AND deleted_at IS NULL")
        ?.c ?? 0
    const sessionsCompletedThisWeek =
      this.db.get<{ c: number }>(
        "SELECT COUNT(*) AS c FROM exposure_sessions WHERE started_at >= :w AND status IN ('completed','ended_early')",
        { ':w': weekAgo }
      )?.c ?? 0
    const sessionsAwaitingReview =
      this.db.get<{ c: number }>("SELECT COUNT(*) AS c FROM exposure_sessions WHERE review_status = 'awaiting_review'")
        ?.c ?? 0
    const reflectionsAwaitingResponse =
      this.db.get<{ c: number }>(
        "SELECT COUNT(*) AS c FROM exposure_sessions WHERE reflection_status = 'submitted' AND review_status = 'awaiting_review'"
      )?.c ?? 0
    const exercisesDueThisWeek =
      this.db.get<{ c: number }>(
        "SELECT COUNT(*) AS c FROM exposure_exercises WHERE due_date IS NOT NULL AND due_date <= :ahead AND status IN ('active','repeat','approved')",
        { ':ahead': new Date(Date.now() + 7 * 86400000).toISOString() }
      )?.c ?? 0

    const recentSessions = this.db.all<Record<string, unknown>>(
      `SELECT s.id, s.started_at, s.status, s.patient_requested_review,
        p.display_name AS patient_name, e.title AS exercise_title
       FROM exposure_sessions s
       LEFT JOIN patients p ON p.id = s.patient_id
       LEFT JOIN exposure_exercises e ON e.id = s.exercise_id
       ORDER BY s.started_at DESC LIMIT 6`
    )
    const recentActivity = recentSessions.map((r) => ({
      id: String(r.id),
      kind: 'session',
      at: String(r.started_at),
      text:
        r.status === 'ended_early'
          ? `${r.patient_name} ended “${r.exercise_title}” early and added a note`
          : `${r.patient_name} completed “${r.exercise_title}”`
    }))

    const attentionItems: OverviewSummary['attentionItems'] = []
    if (sessionsAwaitingReview > 0)
      attentionItems.push({
        id: 'att-review',
        kind: 'review',
        text: `${sessionsAwaitingReview} session${sessionsAwaitingReview > 1 ? 's' : ''} awaiting review`
      })
    const requestedReview =
      this.db.get<{ c: number }>(
        'SELECT COUNT(*) AS c FROM exposure_sessions WHERE patient_requested_review = 1 AND review_status != \'reviewed\''
      )?.c ?? 0
    if (requestedReview > 0)
      attentionItems.push({
        id: 'att-requested',
        kind: 'discussion',
        text: `${requestedReview} patient${requestedReview > 1 ? 's' : ''} requested discussion`
      })
    const limitedQuality =
      this.db.get<{ c: number }>(
        "SELECT COUNT(*) AS c FROM exposure_sessions WHERE data_quality = 'limited'"
      )?.c ?? 0
    if (limitedQuality > 0)
      attentionItems.push({
        id: 'att-quality',
        kind: 'data_quality',
        text: `${limitedQuality} wearable recording${limitedQuality > 1 ? 's have' : ' has'} limited signal quality`
      })
    const paused =
      this.db.get<{ c: number }>("SELECT COUNT(*) AS c FROM exposure_exercises WHERE status = 'paused'")?.c ?? 0
    if (paused > 0)
      attentionItems.push({ id: 'att-paused', kind: 'exercise', text: `${paused} exercise${paused > 1 ? 's are' : ' is'} paused` })
    const unread =
      this.db.get<{ c: number }>(
        'SELECT COUNT(*) AS c FROM messages WHERE is_from_clinician = 0 AND read_at IS NULL'
      )?.c ?? 0
    if (unread > 0)
      attentionItems.push({ id: 'att-messages', kind: 'message', text: `${unread} message${unread > 1 ? 's are' : ' is'} unread` })

    const upcomingRows = this.db.all<Record<string, unknown>>(
      `SELECT p.id, p.display_name, p.initials, p.next_appointment_at
       FROM patients p WHERE p.next_appointment_at IS NOT NULL AND p.next_appointment_at >= :now
       ORDER BY p.next_appointment_at ASC LIMIT 5`,
      { ':now': new Date().toISOString() }
    )
    const upcomingAppointments = upcomingRows.map((r) => ({
      patientId: String(r.id),
      patientName: String(r.display_name),
      initials: String(r.initials),
      at: String(r.next_appointment_at),
      sessionsAwaitingReview:
        this.db.get<{ c: number }>(
          "SELECT COUNT(*) AS c FROM exposure_sessions WHERE patient_id = :pid AND review_status = 'awaiting_review'",
          { ':pid': String(r.id) }
        )?.c ?? 0
    }))

    const assignedExercises = this.db.count('exposure_exercises')
    const completedExercises =
      this.db.get<{ c: number }>("SELECT COUNT(*) AS c FROM exposure_exercises WHERE status = 'completed'")?.c ?? 0
    const repeatedAttempts =
      this.db.get<{ c: number }>('SELECT COUNT(*) AS c FROM exposure_sessions s WHERE (SELECT COUNT(*) FROM exposure_sessions s2 WHERE s2.exercise_id = s.exercise_id) > 1')
        ?.c ?? 0
    const totalTimeEngaged =
      this.db.get<{ s: number }>('SELECT COALESCE(SUM(duration_seconds),0) AS s FROM exposure_sessions')?.s ?? 0
    const reflectionsSubmitted =
      this.db.get<{ c: number }>("SELECT COUNT(*) AS c FROM exposure_sessions WHERE reflection_status = 'submitted'")
        ?.c ?? 0
    const totalSessions = this.db.count('exposure_sessions')
    const endedEarly =
      this.db.get<{ c: number }>("SELECT COUNT(*) AS c FROM exposure_sessions WHERE status = 'ended_early'")?.c ?? 0

    return {
      activePatients,
      sessionsCompletedThisWeek,
      sessionsAwaitingReview,
      reflectionsAwaitingResponse,
      exercisesDueThisWeek,
      recentActivity,
      attentionItems,
      upcomingAppointments,
      practiceOverview: {
        assignedExercises,
        completedExercises,
        repeatedAttempts,
        reflectionCompletionRate: totalSessions ? Math.round((reflectionsSubmitted / totalSessions) * 100) : 0,
        totalTimeEngagedSeconds: totalTimeEngaged,
        sessionsEndedEarly: endedEarly
      }
    }
  }

  /* ------------------------- review queue ------------------------- */
  reviewQueue(filters: ReviewQueueFilters): ReviewQueueItem[] {
    const where: string[] = ["s.review_status IN ('awaiting_review','in_review','follow_up_required')"]
    const params: Record<string, unknown> = {}
    if (filters.clinicianId) {
      where.push('s.clinician_id = :cid')
      params[':cid'] = filters.clinicianId
    }
    if (filters.patientId) {
      where.push('s.patient_id = :pid')
      params[':pid'] = filters.patientId
    }
    if (filters.exposureType) {
      where.push('e.exposure_type = :etype')
      params[':etype'] = filters.exposureType
    }
    if (filters.reviewStatus) {
      where.push('s.review_status = :rs')
      params[':rs'] = filters.reviewStatus
    }
    if (filters.patientRequestedReview) where.push('s.patient_requested_review = 1')
    if (filters.tab === 'reflections') where.push("s.reflection_status IN ('submitted','partial')")
    if (filters.tab === 'data_quality') where.push("s.data_quality IN ('limited','fair')")
    if (filters.tab === 'consent') where.push("p.consent_status IN ('pending','withdrawn','expired')")

    const rows = this.db.all<Record<string, unknown>>(
      `SELECT s.id AS session_id, s.status, s.review_status, s.reflection_status, s.data_source,
        s.data_quality, s.started_at, s.patient_requested_review, s.note_to_clinician,
        p.id AS patient_id, p.display_name AS patient_name, p.initials AS patient_initials, p.consent_status,
        e.title AS exercise_title,
        (SELECT first_name || ' ' || last_name FROM clinicians c WHERE c.id = s.clinician_id) AS assigned_clinician
       FROM exposure_sessions s
       LEFT JOIN patients p ON p.id = s.patient_id
       LEFT JOIN exposure_exercises e ON e.id = s.exercise_id
       WHERE ${where.join(' AND ')}
       ORDER BY s.patient_requested_review DESC, s.started_at DESC LIMIT 100`,
      params
    )

    return rows.map((r) => {
      const reasons: string[] = []
      if (r.patient_requested_review) reasons.push('Patient requested discussion')
      if (r.status === 'ended_early') reasons.push('Session ended early')
      if (r.reflection_status === 'partial') reasons.push('Reflection incomplete')
      if (r.data_quality === 'limited') reasons.push('Limited signal quality')
      if (r.consent_status && r.consent_status !== 'current') reasons.push('Consent requires review')
      if (reasons.length === 0) reasons.push('Awaiting clinician review')
      return {
        id: String(r.session_id),
        itemType: 'session' as const,
        patientId: String(r.patient_id),
        patientName: String(r.patient_name),
        patientInitials: String(r.patient_initials),
        exerciseTitle: String(r.exercise_title ?? ''),
        sessionId: String(r.session_id),
        date: String(r.started_at),
        sessionStatus: labelFor(String(r.status)),
        patientNote: r.note_to_clinician ? 'Includes patient note' : '',
        reflectionStatus: labelFor(String(r.reflection_status)),
        dataSource: labelFor(String(r.data_source)),
        dataQuality: labelFor(String(r.data_quality)),
        assignedClinician: String(r.assigned_clinician ?? '—'),
        reviewStatus: labelFor(String(r.review_status)),
        reasons,
        patientRequestedReview: Boolean(r.patient_requested_review)
      }
    })
  }

  /* -------------------------- analytics -------------------------- */
  patientAnalytics(patientId: string): PatientAnalytics {
    const sessions = this.db.all<Record<string, unknown>>(
      `SELECT s.*, e.title AS exercise_title FROM exposure_sessions s
       LEFT JOIN exposure_exercises e ON e.id = s.exercise_id
       WHERE s.patient_id = :pid ORDER BY s.started_at ASC`,
      { ':pid': patientId }
    )
    const exercisesAssigned =
      this.db.get<{ c: number }>('SELECT COUNT(*) AS c FROM exposure_exercises WHERE patient_id = :pid', {
        ':pid': patientId
      })?.c ?? 0
    const exercisesCompleted =
      this.db.get<{ c: number }>(
        "SELECT COUNT(*) AS c FROM exposure_exercises WHERE patient_id = :pid AND status = 'completed'",
        { ':pid': patientId }
      )?.c ?? 0

    const likelihoodTrend = sessions.map((s, i) => ({
      label: `#${i + 1}`,
      before: s.likelihood_before === null ? null : Number(s.likelihood_before),
      after: s.likelihood_after === null ? null : Number(s.likelihood_after)
    }))
    const sudsTrend = sessions.map((s, i) => ({
      label: `#${i + 1}`,
      start: s.suds_start === null ? null : Number(s.suds_start),
      peak: s.suds_peak === null ? null : Number(s.suds_peak),
      end: s.suds_end === null ? null : Number(s.suds_end)
    }))
    const durationTrend = sessions.map((s, i) => ({
      label: `#${i + 1}`,
      seconds: Number(s.duration_seconds ?? 0)
    }))

    const descriptivePatterns = this.buildDescriptivePatterns(sessions)

    return {
      patientId,
      exercisesAssigned,
      exercisesCompleted,
      repeatedAttempts: Math.max(0, sessions.length - exercisesCompleted),
      totalTimeEngagedSeconds: sessions.reduce((sum, s) => sum + Number(s.duration_seconds ?? 0), 0),
      reflectionsCompleted: sessions.filter((s) => s.reflection_status === 'submitted').length,
      sessionsEndedEarly: sessions.filter((s) => s.status === 'ended_early').length,
      patientRequestedReviews: sessions.filter((s) => s.patient_requested_review).length,
      sessionsWithWearableData: sessions.filter((s) => s.wearable_mode !== 'not_used').length,
      likelihoodTrend,
      sudsTrend,
      durationTrend,
      descriptivePatterns
    }
  }

  // Neutral, descriptive observations only — never a conclusion or score.
  private buildDescriptivePatterns(sessions: Record<string, unknown>[]): string[] {
    const patterns: string[] = []
    if (sessions.length >= 2) {
      const last = sessions.slice(-3)
      const durations = last.map((s) => Number(s.duration_seconds ?? 0))
      if (durations.length >= 2 && durations[durations.length - 1] > durations[0]) {
        patterns.push(
          'Across the most recent attempts, time engaged increased even where peak SUDS remained similar.'
        )
      }
      const firstBefore = Number(sessions[0].likelihood_before ?? 0)
      const lastAfter = Number(sessions[sessions.length - 1].likelihood_after ?? 0)
      if (firstBefore && lastAfter && lastAfter < firstBefore) {
        patterns.push(
          'Predicted likelihood of the feared outcome recorded after exercises has generally been lower than the likelihood predicted beforehand.'
        )
      }
    }
    if (patterns.length === 0) {
      patterns.push('Not enough sessions yet to describe a pattern. Descriptive observations appear as data accrues.')
    }
    return patterns
  }

  /* ------------------------ global search ------------------------ */
  globalSearch(query: string, canSeeMessages: boolean): GlobalSearchResults {
    const like = `%${query}%`
    const patients = this.db
      .all<Record<string, unknown>>(
        'SELECT id, display_name, treatment_focus FROM patients WHERE display_name LIKE :q OR treatment_focus LIKE :q LIMIT 6',
        { ':q': like }
      )
      .map((r) => ({ id: String(r.id), label: String(r.display_name), sublabel: String(r.treatment_focus) }))
    const exercises = this.db
      .all<Record<string, unknown>>(
        'SELECT id, title, exposure_type, patient_id FROM exposure_exercises WHERE title LIKE :q LIMIT 6',
        { ':q': like }
      )
      .map((r) => ({
        id: String(r.id),
        label: String(r.title),
        sublabel: labelFor(String(r.exposure_type)),
        patientId: String(r.patient_id)
      }))
    const sessions = this.db
      .all<Record<string, unknown>>(
        `SELECT s.id, e.title AS exercise_title, p.display_name AS patient_name
         FROM exposure_sessions s
         LEFT JOIN exposure_exercises e ON e.id = s.exercise_id
         LEFT JOIN patients p ON p.id = s.patient_id
         WHERE e.title LIKE :q OR p.display_name LIKE :q LIMIT 6`,
        { ':q': like }
      )
      .map((r) => ({
        id: String(r.id),
        label: String(r.exercise_title ?? 'Session'),
        sublabel: String(r.patient_name ?? '')
      }))
    const resources = this.db
      .all<Record<string, unknown>>('SELECT id, title, type FROM resources WHERE title LIKE :q LIMIT 6', {
        ':q': like
      })
      .map((r) => ({ id: String(r.id), label: String(r.title), sublabel: labelFor(String(r.type)) }))

    // Note: message *content* is never returned in search previews. When the
    // clinician lacks message permission, conversations are omitted entirely.
    void canSeeMessages
    void relativeTime
    return { patients, sessions, exercises, resources }
  }
}
