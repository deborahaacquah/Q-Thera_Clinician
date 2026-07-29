import { describe, expect, it } from 'vitest'
import { ROLE_PERMISSIONS, roleHasPermission } from '@shared/domain/permissions'

describe('role permissions', () => {
  it('grants lead clinicians every permission', () => {
    expect(roleHasPermission('lead_clinician', 'manage_team')).toBe(true)
    expect(roleHasPermission('lead_clinician', 'export_reports')).toBe(true)
  })

  it('restricts read-only staff to viewing and reviewing only', () => {
    expect(roleHasPermission('read_only', 'view_patients')).toBe(true)
    expect(roleHasPermission('read_only', 'review_sessions')).toBe(true)
    expect(roleHasPermission('read_only', 'assign_exercises')).toBe(false)
    expect(roleHasPermission('read_only', 'export_reports')).toBe(false)
    expect(roleHasPermission('read_only', 'manage_team')).toBe(false)
  })

  it('does not let a research reviewer add notes or message patients', () => {
    expect(roleHasPermission('research_reviewer', 'add_notes')).toBe(false)
    expect(roleHasPermission('research_reviewer', 'message_patients')).toBe(false)
    expect(roleHasPermission('research_reviewer', 'view_physiological_data')).toBe(true)
  })

  it('gives supervisors team management but not exercise assignment', () => {
    expect(roleHasPermission('supervisor', 'manage_team')).toBe(true)
    expect(roleHasPermission('supervisor', 'assign_exercises')).toBe(false)
  })

  it('defines a permission set for every role', () => {
    for (const role of Object.keys(ROLE_PERMISSIONS)) {
      expect(Array.isArray(ROLE_PERMISSIONS[role as keyof typeof ROLE_PERMISSIONS])).toBe(true)
    }
  })
})
