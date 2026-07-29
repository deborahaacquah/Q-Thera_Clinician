import type { Db } from '../database/db'
import type { ApplicationSettings, AuditLog, Clinician, TeamMember } from '@shared/domain/models'
import type { AuditFilters } from '@shared/validation/schemas'
import type { ClinicalRole, NotificationType } from '@shared/domain/enums'
import { mapAudit, mapClinician } from './mappers'
import { newId, nowIso } from '../database/ids'

const DEFAULT_SETTINGS: ApplicationSettings = {
  prototypeMode: true,
  useSimulatedPhysiologicalData: true,
  interfaceDensity: 'comfortable',
  textScale: 1,
  reducedMotion: false,
  highContrast: false,
  chartPatternEnhancement: false,
  dataRetentionDays: 365,
  notificationPreferences: {
    review_required: true,
    patient_message: true,
    session: true,
    exercise: true,
    appointment: true,
    wearable: true,
    data_sync: true,
    consent: true,
    organisation: true
  }
}

export class AdminRepository {
  constructor(private db: Db) {}

  /* --------------------------- clinicians --------------------------- */
  getClinicianById(id: string): Clinician | null {
    const row = this.db.get(
      `SELECT c.*, (SELECT COUNT(*) FROM patients p WHERE p.assigned_clinician_id = c.id AND p.deleted_at IS NULL) AS assigned_patient_count
       FROM clinicians c WHERE c.id = :id`,
      { ':id': id }
    )
    return row ? mapClinician(row) : null
  }

  getClinicianByEmail(email: string): (Clinician & { passwordHash: string }) | null {
    const row = this.db.get<Record<string, unknown>>(
      `SELECT c.*, (SELECT COUNT(*) FROM patients p WHERE p.assigned_clinician_id = c.id) AS assigned_patient_count
       FROM clinicians c WHERE lower(c.email) = lower(:email)`,
      { ':email': email }
    )
    if (!row) return null
    return { ...mapClinician(row), passwordHash: String(row.password_hash ?? '') }
  }

  listTeam(): TeamMember[] {
    const rows = this.db.all(
      `SELECT c.*, (SELECT COUNT(*) FROM patients p WHERE p.assigned_clinician_id = c.id AND p.deleted_at IS NULL) AS assigned_patient_count
       FROM clinicians c WHERE c.deleted_at IS NULL ORDER BY c.last_name ASC`
    )
    return rows.map((r: Record<string, unknown>) => {
      const assigned = this.db
        .all<{ id: string }>('SELECT id FROM patients WHERE assigned_clinician_id = :id', { ':id': String(r.id) })
        .map((p) => p.id)
      return {
        ...mapClinician(r),
        assignedPatients: assigned,
        lastActiveAt: (r.last_active_at as string) ?? null,
        temporaryAccessUntil: (r.temporary_access_until as string) ?? null
      }
    })
  }

  updateRole(memberId: string, role: ClinicalRole): TeamMember | null {
    this.db.run('UPDATE clinicians SET role = :role, updated_at = :now WHERE id = :id', {
      ':role': role,
      ':now': nowIso(),
      ':id': memberId
    })
    return this.listTeam().find((m) => m.id === memberId) ?? null
  }

  setActive(memberId: string, active: boolean): TeamMember | null {
    this.db.run('UPDATE clinicians SET status = :status, updated_at = :now WHERE id = :id', {
      ':status': active ? 'active' : 'disabled',
      ':now': nowIso(),
      ':id': memberId
    })
    return this.listTeam().find((m) => m.id === memberId) ?? null
  }

  /* ----------------------------- audit ----------------------------- */
  addAudit(
    actorId: string,
    action: string,
    entityType: string,
    entityId: string | null,
    result: 'success' | 'denied' | 'error',
    metadata: Record<string, unknown> = {}
  ): void {
    this.db.run(
      `INSERT INTO audit_logs (id, actor_id, action, entity_type, entity_id, timestamp, metadata, result)
       VALUES (:id,:actor,:action,:etype,:eid,:ts,:meta,:result)`,
      {
        ':id': newId('aud'),
        ':actor': actorId,
        ':action': action,
        ':etype': entityType,
        ':eid': entityId,
        ':ts': nowIso(),
        ':meta': JSON.stringify(metadata),
        ':result': result
      }
    )
  }

  listAudit(filters: AuditFilters): { items: AuditLog[]; total: number } {
    const where: string[] = ['1=1']
    const params: Record<string, unknown> = {}
    if (filters.actorId) {
      where.push('a.actor_id = :actor')
      params[':actor'] = filters.actorId
    }
    if (filters.action) {
      where.push('a.action LIKE :action')
      params[':action'] = `%${filters.action}%`
    }
    if (filters.entityType) {
      where.push('a.entity_type = :etype')
      params[':etype'] = filters.entityType
    }
    const whereSql = `WHERE ${where.join(' AND ')}`
    const total = this.db.get<{ c: number }>(`SELECT COUNT(*) AS c FROM audit_logs a ${whereSql}`, params)
    const offset = (filters.page - 1) * filters.pageSize
    const rows = this.db.all(
      `SELECT a.*, COALESCE(c.first_name || ' ' || c.last_name, a.actor_id) AS actor_name
       FROM audit_logs a LEFT JOIN clinicians c ON c.id = a.actor_id
       ${whereSql} ORDER BY a.timestamp DESC LIMIT :limit OFFSET :offset`,
      { ...params, ':limit': filters.pageSize, ':offset': offset }
    )
    return { items: rows.map(mapAudit), total: total?.c ?? 0 }
  }

  /* ---------------------------- settings ---------------------------- */
  getSettings(): ApplicationSettings {
    const row = this.db.get<{ data: string }>('SELECT data FROM application_settings WHERE id = 1')
    if (!row) return DEFAULT_SETTINGS
    try {
      return { ...DEFAULT_SETTINGS, ...(JSON.parse(row.data) as Partial<ApplicationSettings>) }
    } catch {
      return DEFAULT_SETTINGS
    }
  }

  saveSettings(settings: ApplicationSettings): ApplicationSettings {
    this.db.run(
      'INSERT INTO application_settings (id, data) VALUES (1, :data) ON CONFLICT(id) DO UPDATE SET data = :data',
      { ':data': JSON.stringify(settings) }
    )
    return settings
  }

  addNotification(
    userId: string,
    type: NotificationType,
    title: string,
    message: string,
    relatedEntityType: string | null,
    relatedEntityId: string | null
  ): void {
    this.db.run(
      `INSERT INTO notifications (id,user_id,type,title,message,related_entity_type,related_entity_id,created_at)
       VALUES (:id,:uid,:type,:title,:msg,:ret,:rei,:now)`,
      {
        ':id': newId('ntf'),
        ':uid': userId,
        ':type': type,
        ':title': title,
        ':msg': message,
        ':ret': relatedEntityType,
        ':rei': relatedEntityId,
        ':now': nowIso()
      }
    )
  }
}

export { DEFAULT_SETTINGS }
