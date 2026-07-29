import type { Db } from '../database/db'
import type {
  ExposureSession,
  PhaseBand,
  SafetyBehaviour,
  SessionDetailBundle
} from '@shared/domain/models'
import type { MarkReviewedInput, SessionFilters } from '@shared/validation/schemas'
import {
  mapEvent,
  mapExercise,
  mapNote,
  mapPhysiological,
  mapReflection,
  mapSession,
  mapSuds
} from './mappers'
import { nowIso } from '../database/ids'

const SELECT = `
  SELECT s.*,
    p.display_name AS patient_name,
    e.title AS exercise_title,
    e.exposure_type AS exposure_type,
    (SELECT COUNT(*) FROM session_events se WHERE se.session_id = s.id
       AND se.event_type NOT IN ('pause','resume')) AS marked_event_count
  FROM exposure_sessions s
  LEFT JOIN patients p ON p.id = s.patient_id
  LEFT JOIN exposure_exercises e ON e.id = s.exercise_id
`

export class SessionRepository {
  constructor(private db: Db) {}

  list(filters: SessionFilters): { items: ExposureSession[]; total: number } {
    const where: string[] = ['1=1']
    const params: Record<string, unknown> = {}
    const add = (clause: string, key: string, value: unknown) => {
      where.push(clause)
      params[key] = value
    }
    if (filters.search) add('(p.display_name LIKE :search OR e.title LIKE :search)', ':search', `%${filters.search}%`)
    if (filters.patientId) add('s.patient_id = :pid', ':pid', filters.patientId)
    if (filters.clinicianId) add('s.clinician_id = :cid', ':cid', filters.clinicianId)
    if (filters.exerciseId) add('s.exercise_id = :eid', ':eid', filters.exerciseId)
    if (filters.exposureType) add('e.exposure_type = :etype', ':etype', filters.exposureType)
    if (filters.status) add('s.status = :status', ':status', filters.status)
    if (filters.reviewStatus) add('s.review_status = :rstatus', ':rstatus', filters.reviewStatus)
    if (filters.reflectionStatus) add('s.reflection_status = :refl', ':refl', filters.reflectionStatus)
    if (filters.dataQuality) add('s.data_quality = :dq', ':dq', filters.dataQuality)
    if (filters.patientRequestedReview !== undefined)
      add('s.patient_requested_review = :prr', ':prr', filters.patientRequestedReview ? 1 : 0)
    if (filters.wearableUsed !== undefined)
      where.push(filters.wearableUsed ? "s.wearable_mode != 'not_used'" : "s.wearable_mode = 'not_used'")
    if (filters.rangeStart) add('s.started_at >= :rs', ':rs', filters.rangeStart)
    if (filters.rangeEnd) add('s.started_at <= :re', ':re', filters.rangeEnd)

    const whereSql = `WHERE ${where.join(' AND ')}`
    const total = this.db.get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM exposure_sessions s
        LEFT JOIN patients p ON p.id = s.patient_id
        LEFT JOIN exposure_exercises e ON e.id = s.exercise_id ${whereSql}`,
      params
    )
    const offset = (filters.page - 1) * filters.pageSize
    const rows = this.db.all(
      `${SELECT} ${whereSql} ORDER BY s.started_at DESC LIMIT :limit OFFSET :offset`,
      { ...params, ':limit': filters.pageSize, ':offset': offset }
    )
    return { items: rows.map(mapSession), total: total?.c ?? 0 }
  }

  getById(id: string): ExposureSession | null {
    const row = this.db.get(`${SELECT} WHERE s.id = :id`, { ':id': id })
    return row ? mapSession(row) : null
  }

  getDetail(id: string): SessionDetailBundle | null {
    const session = this.getById(id)
    if (!session) return null
    const exerciseRow = this.db.get('SELECT * FROM exposure_exercises WHERE id = :id', {
      ':id': session.exerciseId
    })
    const events = this.db
      .all('SELECT * FROM session_events WHERE session_id = :id ORDER BY elapsed_seconds ASC', { ':id': id })
      .map(mapEvent)
    const suds = this.db
      .all('SELECT * FROM suds_ratings WHERE session_id = :id ORDER BY elapsed_seconds ASC', { ':id': id })
      .map(mapSuds)
    const physiological = this.db
      .all('SELECT * FROM physiological_samples WHERE session_id = :id ORDER BY elapsed_seconds ASC', { ':id': id })
      .map(mapPhysiological)
    const reflectionRow = this.db.get('SELECT * FROM reflections WHERE session_id = :id', { ':id': id })
    const safetyBehaviours: SafetyBehaviour[] = this.db
      .all('SELECT * FROM safety_behaviours WHERE session_id = :id', { ':id': id })
      .map((r: Record<string, unknown>) => ({
        id: String(r.id),
        sessionId: String(r.session_id),
        description: String(r.description),
        frequency: String(r.frequency ?? ''),
        source: String(r.source) as SafetyBehaviour['source']
      }))
    const notes = this.db
      .all(
        `SELECT n.*, c.first_name || ' ' || c.last_name AS author_name
         FROM clinician_notes n LEFT JOIN clinicians c ON c.id = n.author_id
         WHERE n.session_id = :id AND n.deleted_at IS NULL ORDER BY n.created_at ASC`,
        { ':id': id }
      )
      .map(mapNote)

    return {
      session,
      exercise: exerciseRow ? mapExercise(exerciseRow) : null,
      events,
      suds,
      physiological,
      reflection: reflectionRow ? mapReflection(reflectionRow) : null,
      safetyBehaviours,
      notes,
      phaseBands: this.derivePhaseBands(session.durationSeconds, events)
    }
  }

  // Derives soft phase bands from pause/resume markers and total duration.
  private derivePhaseBands(duration: number, events: ReturnType<typeof mapEvent>[]): PhaseBand[] {
    if (duration <= 0) return []
    const exposureStart = Math.min(Math.round(duration * 0.16), 90)
    const recoveryStart = Math.max(exposureStart + 1, Math.round(duration * 0.78))
    const bands: PhaseBand[] = [
      { phase: 'baseline', startSeconds: 0, endSeconds: exposureStart },
      { phase: 'exposure', startSeconds: exposureStart, endSeconds: recoveryStart },
      { phase: 'recovery', startSeconds: recoveryStart, endSeconds: duration }
    ]
    const pause = events.find((e) => e.eventType === 'pause')
    const resume = events.find((e) => e.eventType === 'resume')
    if (pause && resume && resume.elapsedSeconds > pause.elapsedSeconds) {
      bands.push({ phase: 'pause', startSeconds: pause.elapsedSeconds, endSeconds: resume.elapsedSeconds })
    }
    return bands
  }

  markReviewed(input: MarkReviewedInput, reviewerId: string): ExposureSession | null {
    const existing = this.getById(input.sessionId)
    if (!existing) return null
    this.db.run(
      `UPDATE exposure_sessions
       SET review_status = :rs, reviewed_by = :by, reviewed_at = :at, updated_at = :at
       WHERE id = :id`,
      { ':rs': input.reviewStatus, ':by': reviewerId, ':at': nowIso(), ':id': input.sessionId }
    )
    return this.getById(input.sessionId)
  }

  countAwaitingReview(): number {
    const row = this.db.get<{ c: number }>(
      "SELECT COUNT(*) AS c FROM exposure_sessions WHERE review_status = 'awaiting_review'"
    )
    return row?.c ?? 0
  }
}
