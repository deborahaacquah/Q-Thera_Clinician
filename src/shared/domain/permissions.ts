// Role-based permission model. Enforced in BOTH the renderer (to hide controls)
// and the main process (the actual security boundary). Hiding a button is not
// sufficient — every sensitive IPC handler re-checks these.

import type { ClinicalRole } from './enums'

export const PERMISSIONS = [
  'view_patients',
  'assign_exercises',
  'review_sessions',
  'view_physiological_data',
  'add_notes',
  'message_patients',
  'export_reports',
  'manage_resources',
  'manage_team',
  'change_settings'
] as const

export type Permission = (typeof PERMISSIONS)[number]

const ALL: Permission[] = [...PERMISSIONS]

export const ROLE_PERMISSIONS: Record<ClinicalRole, Permission[]> = {
  lead_clinician: ALL,
  administrator: ALL,
  therapist: [
    'view_patients',
    'assign_exercises',
    'review_sessions',
    'view_physiological_data',
    'add_notes',
    'message_patients',
    'export_reports',
    'manage_resources'
  ],
  supervisor: [
    'view_patients',
    'review_sessions',
    'view_physiological_data',
    'add_notes',
    'export_reports',
    'manage_team'
  ],
  clinical_reviewer: [
    'view_patients',
    'review_sessions',
    'view_physiological_data',
    'add_notes'
  ],
  research_reviewer: ['view_patients', 'review_sessions', 'view_physiological_data'],
  read_only: ['view_patients', 'review_sessions']
}

export function roleHasPermission(role: ClinicalRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false
}

export const PERMISSION_LABELS: Record<Permission, string> = {
  view_patients: 'View patients',
  assign_exercises: 'Assign exercises',
  review_sessions: 'Review sessions',
  view_physiological_data: 'View physiological data',
  add_notes: 'Add notes',
  message_patients: 'Message patients',
  export_reports: 'Export reports',
  manage_resources: 'Manage resources',
  manage_team: 'Manage team',
  change_settings: 'Change settings'
}
