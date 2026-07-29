// Q-Thera shared domain enums.
// These string-literal unions are the single source of truth for status
// vocabularies used across the main process, preload and renderer.

export const CLINICAL_ROLES = [
  'lead_clinician',
  'therapist',
  'supervisor',
  'clinical_reviewer',
  'research_reviewer',
  'administrator',
  'read_only'
] as const
export type ClinicalRole = (typeof CLINICAL_ROLES)[number]

export const PATIENT_STATUSES = ['active', 'inactive', 'on_hold', 'archived'] as const
export type PatientStatus = (typeof PATIENT_STATUSES)[number]

export const CONSENT_STATUSES = ['current', 'pending', 'withdrawn', 'expired'] as const
export type ConsentStatus = (typeof CONSENT_STATUSES)[number]

export const WEARABLE_STATUSES = [
  'connected',
  'disconnected',
  'not_provisioned',
  'low_battery'
] as const
export type WearableStatus = (typeof WEARABLE_STATUSES)[number]

export const PLAN_STATUSES = ['draft', 'active', 'paused', 'completed', 'archived'] as const
export type PlanStatus = (typeof PLAN_STATUSES)[number]

export const EXPOSURE_TYPES = [
  'in_vivo',
  'imaginal',
  'interoceptive',
  'exposure_response_prevention',
  'other'
] as const
export type ExposureType = (typeof EXPOSURE_TYPES)[number]

export const EXERCISE_STATUSES = [
  'draft',
  'approved',
  'active',
  'repeat',
  'paused',
  'completed',
  'archived'
] as const
export type ExerciseStatus = (typeof EXERCISE_STATUSES)[number]

export const WEARABLE_REQUIREMENTS = ['required', 'optional', 'not_used', 'simulation'] as const
export type WearableRequirement = (typeof WEARABLE_REQUIREMENTS)[number]

export const SESSION_STATUSES = [
  'active',
  'paused',
  'completed',
  'ended_early',
  'interrupted',
  'reflection_pending'
] as const
export type SessionStatus = (typeof SESSION_STATUSES)[number]

export const REVIEW_STATUSES = [
  'awaiting_review',
  'in_review',
  'reviewed',
  'follow_up_required'
] as const
export type ReviewStatus = (typeof REVIEW_STATUSES)[number]

export const REFLECTION_STATUSES = ['pending', 'partial', 'submitted', 'none'] as const
export type ReflectionStatus = (typeof REFLECTION_STATUSES)[number]

export const SESSION_PHASES = [
  'baseline',
  'exposure',
  'pause',
  'recovery',
  'reflection'
] as const
export type SessionPhase = (typeof SESSION_PHASES)[number]

export const EVENT_TYPES = [
  'trigger_occurred',
  'distress_increased',
  'urge_to_escape',
  'stayed_with_exercise',
  'safety_behaviour_used',
  'surprising_moment',
  'feared_event_occurred',
  'pause',
  'resume',
  'custom'
] as const
export type EventType = (typeof EVENT_TYPES)[number]

export const DATA_SOURCES = [
  'real_device',
  'imported',
  'patient_self_report',
  'clinician_entered',
  'simulated'
] as const
export type DataSource = (typeof DATA_SOURCES)[number]

export const DATA_QUALITY_LEVELS = ['good', 'fair', 'limited', 'unavailable'] as const
export type DataQuality = (typeof DATA_QUALITY_LEVELS)[number]

export const SYNC_STATUSES = [
  'local_only',
  'pending',
  'syncing',
  'synced',
  'failed',
  'conflict'
] as const
export type SyncStatus = (typeof SYNC_STATUSES)[number]

export const NOTE_TYPES = [
  'session_review',
  'exposure_plan',
  'appointment',
  'patient_visible_comment',
  'clinical_team',
  'private_draft'
] as const
export type NoteType = (typeof NOTE_TYPES)[number]

export const NOTE_VISIBILITIES = ['patient_shared', 'clinical_team_only', 'private_draft'] as const
export type NoteVisibility = (typeof NOTE_VISIBILITIES)[number]

export const MESSAGE_STATUSES = ['sent', 'delivered', 'read', 'failed', 'scheduled'] as const
export type MessageStatus = (typeof MESSAGE_STATUSES)[number]

export const RESOURCE_TYPES = [
  'patient_education',
  'exposure_preparation',
  'reflection_prompt',
  'worksheet',
  'clinician_guide',
  'technical_help',
  'wearable_guidance',
  'clinic_policy',
  'consent_privacy',
  'accessibility',
  'session_template'
] as const
export type ResourceType = (typeof RESOURCE_TYPES)[number]

export const RESOURCE_REVIEW_STATES = [
  'draft',
  'reviewed',
  'approved_for_patient_use',
  'archived'
] as const
export type ResourceReviewState = (typeof RESOURCE_REVIEW_STATES)[number]

export const RESOURCE_AUDIENCES = ['patient', 'clinician', 'team', 'mixed'] as const
export type ResourceAudience = (typeof RESOURCE_AUDIENCES)[number]

export const NOTIFICATION_TYPES = [
  'review_required',
  'patient_message',
  'session',
  'exercise',
  'appointment',
  'wearable',
  'data_sync',
  'consent',
  'organisation'
] as const
export type NotificationType = (typeof NOTIFICATION_TYPES)[number]

export const REPORT_TYPES = [
  'individual_session',
  'patient_progress',
  'exposure_practice',
  'prediction_outcome',
  'reflection_summary',
  'data_quality',
  'exercise_adherence'
] as const
export type ReportType = (typeof REPORT_TYPES)[number]

export const COMPLETION_REASONS = [
  'completed_as_planned',
  'completed_early',
  'ended_early_by_patient',
  'interrupted',
  'time_elapsed'
] as const
export type CompletionReason = (typeof COMPLETION_REASONS)[number]

// Human-readable labels for enum values used across the UI.
export const ENUM_LABELS: Record<string, string> = {
  // roles
  lead_clinician: 'Lead clinician',
  therapist: 'Therapist',
  supervisor: 'Supervisor',
  clinical_reviewer: 'Clinical reviewer',
  research_reviewer: 'Research reviewer',
  administrator: 'Administrator',
  read_only: 'Read-only staff',
  // exposure types
  in_vivo: 'In-vivo',
  imaginal: 'Imaginal',
  interoceptive: 'Interoceptive',
  exposure_response_prevention: 'Exposure & response prevention',
  other: 'Other',
  // session statuses
  active: 'Active',
  paused: 'Paused',
  completed: 'Completed',
  ended_early: 'Ended early',
  interrupted: 'Interrupted',
  reflection_pending: 'Reflection pending',
  // review statuses
  awaiting_review: 'Awaiting review',
  in_review: 'In review',
  reviewed: 'Reviewed',
  follow_up_required: 'Follow-up required',
  // reflection
  pending: 'Pending',
  partial: 'Partial',
  submitted: 'Submitted',
  none: 'None',
  // data source
  real_device: 'Real device data',
  imported: 'Imported data',
  patient_self_report: 'Patient self-report',
  clinician_entered: 'Clinician-entered data',
  simulated: 'Prototype / Simulated Data',
  // data quality
  good: 'Good',
  fair: 'Fair',
  limited: 'Limited',
  unavailable: 'Unavailable',
  // sync
  local_only: 'Local only',
  syncing: 'Syncing',
  synced: 'Synced',
  failed: 'Failed',
  conflict: 'Conflict',
  // phases
  baseline: 'Baseline',
  exposure: 'Exposure',
  pause: 'Pause',
  recovery: 'Recovery',
  reflection: 'Reflection',
  // note visibility
  patient_shared: 'Shared with patient',
  clinical_team_only: 'Clinical team only',
  private_draft: 'Private draft',
  // consent
  current: 'Current',
  withdrawn: 'Withdrawn',
  expired: 'Expired',
  // wearable
  connected: 'Connected',
  disconnected: 'Disconnected',
  not_provisioned: 'Not provisioned',
  low_battery: 'Low battery',
  // event types
  trigger_occurred: 'Trigger occurred',
  distress_increased: 'Distress increased',
  urge_to_escape: 'Urge to escape',
  stayed_with_exercise: 'Stayed with the exercise',
  safety_behaviour_used: 'Safety behaviour used',
  surprising_moment: 'Something surprised me',
  feared_event_occurred: 'Feared event occurred',
  resume: 'Resume',
  custom: 'Custom',
  // patient status
  inactive: 'Inactive',
  on_hold: 'On hold',
  archived: 'Archived',
  // plan / exercise
  draft: 'Draft',
  approved: 'Approved',
  repeat: 'Repeat',
  // wearable requirement
  required: 'Required',
  optional: 'Optional',
  not_used: 'Not used',
  simulation: 'Prototype simulation'
}

export function labelFor(value: string | null | undefined): string {
  if (!value) return '—'
  return ENUM_LABELS[value] ?? value
}
