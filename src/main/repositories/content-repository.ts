import type { Db } from '../database/db'
import type {
  ClinicianNote,
  Conversation,
  Message,
  Notification,
  Report,
  Resource
} from '@shared/domain/models'
import type {
  AssignResourceInput,
  CreateNoteInput,
  ImportResourceInput,
  ResourceFilters,
  SendMessageInput,
  UpdateNoteInput
} from '@shared/validation/schemas'
import type { ReportType } from '@shared/domain/enums'
import { mapConversation, mapMessage, mapNote, mapNotification, mapResource } from './mappers'
import { newId, nowIso } from '../database/ids'

export class ContentRepository {
  constructor(private db: Db) {}

  /* ---------------------------- notes ---------------------------- */
  listNotesForPatient(patientId: string): ClinicianNote[] {
    return this.db
      .all(
        `SELECT n.*, c.first_name || ' ' || c.last_name AS author_name
         FROM clinician_notes n LEFT JOIN clinicians c ON c.id = n.author_id
         WHERE n.patient_id = :pid AND n.deleted_at IS NULL ORDER BY n.created_at DESC`,
        { ':pid': patientId }
      )
      .map(mapNote)
  }

  getNoteById(id: string): ClinicianNote | null {
    const row = this.db.get(
      `SELECT n.*, c.first_name || ' ' || c.last_name AS author_name
       FROM clinician_notes n LEFT JOIN clinicians c ON c.id = n.author_id WHERE n.id = :id`,
      { ':id': id }
    )
    return row ? mapNote(row) : null
  }

  createNote(input: CreateNoteInput, authorId: string): ClinicianNote {
    const id = newId('note')
    const now = nowIso()
    this.db.run(
      `INSERT INTO clinician_notes
        (id, patient_id, session_id, exercise_id, author_id, note_type, content, visibility,
         anchor_elapsed_seconds, version, created_at, updated_at)
       VALUES (:id,:pid,:sid,:eid,:author,:type,:content,:vis,:anchor,1,:now,:now)`,
      {
        ':id': id,
        ':pid': input.patientId,
        ':sid': input.sessionId,
        ':eid': input.exerciseId,
        ':author': authorId,
        ':type': input.noteType,
        ':content': input.content,
        ':vis': input.visibility,
        ':anchor': input.anchorElapsedSeconds,
        ':now': now
      }
    )
    return this.getNoteById(id)!
  }

  updateNote(input: UpdateNoteInput): ClinicianNote | null {
    const existing = this.getNoteById(input.id)
    if (!existing) return null
    this.db.run(
      `UPDATE clinician_notes SET content = :content, visibility = COALESCE(:vis, visibility),
        version = version + 1, updated_at = :now WHERE id = :id`,
      { ':content': input.content, ':vis': input.visibility ?? null, ':now': nowIso(), ':id': input.id }
    )
    return this.getNoteById(input.id)
  }

  /* -------------------------- messaging -------------------------- */
  listConversations(): Conversation[] {
    return this.db
      .all(
        `SELECT conv.id, conv.patient_id,
           p.display_name AS patient_name, p.initials AS patient_initials, p.treatment_focus,
           COALESCE((SELECT body FROM messages m WHERE m.conversation_id = conv.id ORDER BY m.created_at DESC LIMIT 1), '') AS last_message_preview,
           COALESCE((SELECT created_at FROM messages m WHERE m.conversation_id = conv.id ORDER BY m.created_at DESC LIMIT 1), conv.created_at) AS last_message_at,
           (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = conv.id AND m.is_from_clinician = 0 AND m.read_at IS NULL) AS unread_count
         FROM conversations conv
         LEFT JOIN patients p ON p.id = conv.patient_id
         ORDER BY last_message_at DESC`
      )
      .map(mapConversation)
  }

  listMessages(conversationId: string): Message[] {
    return this.db
      .all(
        `SELECT m.*,
           CASE WHEN m.is_from_clinician = 1
             THEN (SELECT first_name || ' ' || last_name FROM clinicians WHERE id = m.sender_id)
             ELSE (SELECT display_name FROM patients WHERE id = m.sender_id) END AS sender_name
         FROM messages m WHERE m.conversation_id = :cid ORDER BY m.created_at ASC`,
        { ':cid': conversationId }
      )
      .map(mapMessage)
  }

  sendMessage(input: SendMessageInput, senderId: string): Message {
    const conv = this.db.get<{ patient_id: string }>(
      'SELECT patient_id FROM conversations WHERE id = :id',
      { ':id': input.conversationId }
    )
    const id = newId('msg')
    const now = nowIso()
    this.db.run(
      `INSERT INTO messages
        (id, conversation_id, sender_id, receiver_id, is_from_clinician, body, created_at, read_at,
         linked_session_id, linked_exercise_id, status)
       VALUES (:id,:cid,:sender,:receiver,1,:body,:now,:now,:sid,:eid,'sent')`,
      {
        ':id': id,
        ':cid': input.conversationId,
        ':sender': senderId,
        ':receiver': conv?.patient_id ?? '',
        ':body': input.body,
        ':now': now,
        ':sid': input.linkedSessionId,
        ':eid': input.linkedExerciseId
      }
    )
    return this.db
      .all(
        `SELECT m.*, (SELECT first_name || ' ' || last_name FROM clinicians WHERE id = m.sender_id) AS sender_name
         FROM messages m WHERE m.id = :id`,
        { ':id': id }
      )
      .map(mapMessage)[0]
  }

  markConversationRead(conversationId: string): void {
    this.db.run(
      'UPDATE messages SET read_at = :now WHERE conversation_id = :cid AND is_from_clinician = 0 AND read_at IS NULL',
      { ':now': nowIso(), ':cid': conversationId }
    )
  }

  /* -------------------------- resources -------------------------- */
  listResources(filters: ResourceFilters): Resource[] {
    const where: string[] = ['1=1']
    const params: Record<string, unknown> = {}
    if (filters.search) {
      where.push('(title LIKE :q OR description LIKE :q)')
      params[':q'] = `%${filters.search}%`
    }
    if (filters.type) {
      where.push('type = :type')
      params[':type'] = filters.type
    }
    if (filters.audience) {
      where.push('audience = :aud')
      params[':aud'] = filters.audience
    }
    return this.db
      .all(
        `SELECT r.*, (SELECT COUNT(*) FROM resource_assignments ra WHERE ra.resource_id = r.id) AS assigned_patient_count
         FROM resources r WHERE ${where.join(' AND ')} ORDER BY r.updated_at DESC`,
        params
      )
      .map(mapResource)
  }

  importResource(input: ImportResourceInput, fileReference: string | null, format: string): Resource {
    const id = newId('res')
    const now = nowIso()
    this.db.run(
      `INSERT INTO resources (id,title,description,type,audience,language,estimated_duration,author,review_status,file_reference,format,created_at,updated_at)
       VALUES (:id,:title,:desc,:type,:aud,:lang,'',:author,'draft',:file,:format,:now,:now)`,
      {
        ':id': id,
        ':title': input.title,
        ':desc': input.description,
        ':type': input.type,
        ':aud': input.audience,
        ':lang': input.language,
        ':author': 'Imported',
        ':file': fileReference,
        ':format': format,
        ':now': now
      }
    )
    return this.db
      .all('SELECT *, 0 AS assigned_patient_count FROM resources WHERE id = :id', { ':id': id })
      .map(mapResource)[0]
  }

  assignResource(input: AssignResourceInput): void {
    this.db.run(
      'INSERT INTO resource_assignments (id, resource_id, patient_id, assigned_at) VALUES (:id,:rid,:pid,:now)',
      { ':id': newId('ra'), ':rid': input.resourceId, ':pid': input.patientId, ':now': nowIso() }
    )
  }

  /* ------------------------ notifications ------------------------ */
  listNotifications(userId: string, unreadOnly: boolean): Notification[] {
    const where = unreadOnly ? 'user_id = :uid AND read_at IS NULL' : 'user_id = :uid'
    return this.db
      .all(`SELECT * FROM notifications WHERE ${where} ORDER BY created_at DESC`, { ':uid': userId })
      .map(mapNotification)
  }

  markNotificationRead(id: string): void {
    this.db.run('UPDATE notifications SET read_at = :now WHERE id = :id', { ':now': nowIso(), ':id': id })
  }

  markAllNotificationsRead(userId: string): number {
    const before = this.db.get<{ c: number }>(
      'SELECT COUNT(*) AS c FROM notifications WHERE user_id = :uid AND read_at IS NULL',
      { ':uid': userId }
    )
    this.db.run('UPDATE notifications SET read_at = :now WHERE user_id = :uid AND read_at IS NULL', {
      ':now': nowIso(),
      ':uid': userId
    })
    return before?.c ?? 0
  }

  /* --------------------------- reports --------------------------- */
  saveReport(
    type: ReportType,
    title: string,
    patientId: string | null,
    generatedBy: string,
    rangeStart: string | null,
    rangeEnd: string | null,
    containsSimulated: boolean,
    fileReference: string | null
  ): Report {
    const id = newId('rep')
    const now = nowIso()
    this.db.run(
      `INSERT INTO reports (id,type,title,patient_id,generated_by,generated_at,range_start,range_end,contains_simulated,file_reference)
       VALUES (:id,:type,:title,:pid,:by,:now,:rs,:re,:sim,:file)`,
      {
        ':id': id,
        ':type': type,
        ':title': title,
        ':pid': patientId,
        ':by': generatedBy,
        ':now': now,
        ':rs': rangeStart,
        ':re': rangeEnd,
        ':sim': containsSimulated ? 1 : 0,
        ':file': fileReference
      }
    )
    return {
      id,
      type,
      title,
      patientId,
      patientName: null,
      generatedBy,
      generatedAt: now,
      rangeStart,
      rangeEnd,
      containsSimulated,
      fileReference
    }
  }
}
