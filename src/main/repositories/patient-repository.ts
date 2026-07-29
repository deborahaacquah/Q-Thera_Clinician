import type { Db } from '../database/db'
import type { Patient } from '@shared/domain/models'
import type { CreatePatientInput, PatientFilters, UpdatePatientInput } from '@shared/validation/schemas'
import { mapPatient } from './mappers'
import { newId, nowIso } from '../database/ids'
import { initialsFromName } from '@shared/utilities/format'

const SELECT = `
  SELECT p.*, c.first_name || ' ' || c.last_name AS assigned_clinician_name
  FROM patients p
  LEFT JOIN clinicians c ON c.id = p.assigned_clinician_id
`

export class PatientRepository {
  constructor(private db: Db) {}

  list(filters: PatientFilters): { items: Patient[]; total: number } {
    const where: string[] = ['p.deleted_at IS NULL']
    const params: Record<string, unknown> = {}
    if (filters.search) {
      where.push('(p.display_name LIKE :search OR p.treatment_focus LIKE :search OR p.patient_reference LIKE :search)')
      params[':search'] = `%${filters.search}%`
    }
    if (filters.assignedClinicianId) {
      where.push('p.assigned_clinician_id = :clin')
      params[':clin'] = filters.assignedClinicianId
    }
    if (filters.status) {
      where.push('p.status = :status')
      params[':status'] = filters.status
    }
    if (filters.treatmentFocus) {
      where.push('p.treatment_focus LIKE :focus')
      params[':focus'] = `%${filters.treatmentFocus}%`
    }
    if (filters.consentStatus) {
      where.push('p.consent_status = :consent')
      params[':consent'] = filters.consentStatus
    }
    if (filters.wearableConnected !== undefined) {
      where.push(filters.wearableConnected ? "p.wearable_status = 'connected'" : "p.wearable_status != 'connected'")
    }
    const whereSql = `WHERE ${where.join(' AND ')}`
    const totalRow = this.db.get<{ c: number }>(
      `SELECT COUNT(*) AS c FROM patients p ${whereSql}`,
      params
    )
    const total = totalRow?.c ?? 0
    const offset = (filters.page - 1) * filters.pageSize
    const rows = this.db.all(
      `${SELECT} ${whereSql} ORDER BY p.last_activity_at DESC NULLS LAST, p.display_name ASC LIMIT :limit OFFSET :offset`,
      { ...params, ':limit': filters.pageSize, ':offset': offset }
    )
    return { items: rows.map(mapPatient), total }
  }

  getById(id: string): Patient | null {
    const row = this.db.get(`${SELECT} WHERE p.id = :id AND p.deleted_at IS NULL`, { ':id': id })
    return row ? mapPatient(row) : null
  }

  create(input: CreatePatientInput): Patient {
    const id = newId('pat')
    const now = nowIso()
    const initials = initialsFromName(input.displayName)
    const ref = input.patientReference || `QT-${id.slice(-4).toUpperCase()}`
    this.db.run(
      `INSERT INTO patients
        (id, display_name, initials, pronouns, patient_reference, assigned_clinician_id,
         treatment_focus, current_plan_id, next_appointment_at, connected_at, status,
         consent_status, wearable_status, last_activity_at, created_at, updated_at)
       VALUES (:id,:name,:initials,:pronouns,:ref,:clin,:focus,NULL,NULL,:now,'active','pending','not_provisioned',NULL,:now,:now)`,
      {
        ':id': id,
        ':name': input.displayName,
        ':initials': initials,
        ':pronouns': input.pronouns,
        ':ref': ref,
        ':clin': input.assignedClinicianId,
        ':focus': input.treatmentFocus,
        ':now': now
      }
    )
    return this.getById(id)!
  }

  update(input: UpdatePatientInput): Patient | null {
    const existing = this.getById(input.id)
    if (!existing) return null
    const sets: string[] = []
    const params: Record<string, unknown> = { ':id': input.id, ':now': nowIso() }
    const push = (col: string, key: string, value: unknown) => {
      sets.push(`${col} = :${key}`)
      params[`:${key}`] = value
    }
    if (input.displayName !== undefined) {
      push('display_name', 'name', input.displayName)
      push('initials', 'initials', initialsFromName(input.displayName))
    }
    if (input.pronouns !== undefined) push('pronouns', 'pronouns', input.pronouns)
    if (input.treatmentFocus !== undefined) push('treatment_focus', 'focus', input.treatmentFocus)
    if (input.status !== undefined) push('status', 'status', input.status)
    if (input.nextAppointmentAt !== undefined) push('next_appointment_at', 'appt', input.nextAppointmentAt)
    sets.push('updated_at = :now')
    this.db.run(`UPDATE patients SET ${sets.join(', ')} WHERE id = :id`, params)
    return this.getById(input.id)
  }

  touchActivity(id: string): void {
    this.db.run('UPDATE patients SET last_activity_at = :now, updated_at = :now WHERE id = :id', {
      ':now': nowIso(),
      ':id': id
    })
  }
}
