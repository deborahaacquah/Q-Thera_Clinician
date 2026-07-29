// Zod schemas for every IPC request payload. Validated in the main process
// before any repository work; also used to type the renderer-facing API.

import { z } from 'zod'
import {
  CLINICAL_ROLES,
  DATA_QUALITY_LEVELS,
  EXPOSURE_TYPES,
  NOTE_TYPES,
  NOTE_VISIBILITIES,
  REFLECTION_STATUSES,
  REPORT_TYPES,
  RESOURCE_TYPES,
  REVIEW_STATUSES,
  SESSION_STATUSES,
  WEARABLE_REQUIREMENTS
} from '../domain/enums'
import { PERMISSIONS } from '../domain/permissions'

const idSchema = z.string().min(1).max(64)

export const credentialsSchema = z.object({
  email: z.string().email('Enter a valid work email.'),
  password: z.string().min(1, 'Password is required.'),
  organisationId: z.string().min(1, 'Select your clinical organisation.'),
  rememberDevice: z.boolean().default(false)
})

export const twoFactorSchema = z.object({
  pendingUserId: idSchema,
  code: z
    .string()
    .regex(/^\d{6}$/, 'Enter the 6-digit verification code.')
})

export const passwordResetRequestSchema = z.object({
  email: z.string().email('Enter a valid work email.')
})

export const patientFiltersSchema = z
  .object({
    search: z.string().max(120).optional(),
    assignedClinicianId: z.string().optional(),
    status: z.enum(['active', 'inactive', 'on_hold', 'archived']).optional(),
    treatmentFocus: z.string().optional(),
    consentStatus: z.enum(['current', 'pending', 'withdrawn', 'expired']).optional(),
    wearableConnected: z.boolean().optional(),
    page: z.number().int().min(1).default(1),
    pageSize: z.number().int().min(1).max(100).default(8)
  })
  .default({ page: 1, pageSize: 8 })

export const createPatientSchema = z.object({
  displayName: z.string().min(2, 'Enter the patient name.').max(120),
  pronouns: z.string().max(40).default(''),
  treatmentFocus: z.string().min(2, 'Describe the current treatment focus.').max(200),
  assignedClinicianId: idSchema,
  patientReference: z.string().max(40).optional()
})

export const updatePatientSchema = z.object({
  id: idSchema,
  displayName: z.string().min(2).max(120).optional(),
  pronouns: z.string().max(40).optional(),
  treatmentFocus: z.string().min(2).max(200).optional(),
  status: z.enum(['active', 'inactive', 'on_hold', 'archived']).optional(),
  nextAppointmentAt: z.string().nullable().optional()
})

export const measurementConfigSchema = z.object({
  fearedPrediction: z.boolean().default(true),
  likelihoodBefore: z.boolean().default(true),
  preSessionSuds: z.boolean().default(true),
  midSessionSuds: z.boolean().default(true),
  eventMarkers: z.boolean().default(true),
  heartRate: z.boolean().default(true),
  hrv: z.boolean().default(false),
  signalQuality: z.boolean().default(true),
  postSessionSuds: z.boolean().default(true),
  likelihoodAfter: z.boolean().default(true),
  actualOutcome: z.boolean().default(true),
  learningReflection: z.boolean().default(true),
  safetyBehaviours: z.boolean().default(true),
  noteToClinician: z.boolean().default(true)
})

export const createExerciseSchema = z.object({
  patientId: idSchema,
  planId: z.string().nullable().default(null),
  title: z.string().min(3, 'Give the exercise a clear title.').max(160),
  exposureType: z.enum(EXPOSURE_TYPES),
  goal: z.string().min(3, 'Describe the goal.').max(400),
  description: z.string().max(2000).default(''),
  patientInstructions: z.string().max(2000).default(''),
  clinicianInstructions: z.string().max(2000).default(''),
  approvedBoundaries: z.string().max(1000).default(''),
  stoppingGuidance: z.string().max(1000).default(''),
  locationContext: z.string().max(400).default(''),
  suggestedDurationMinutes: z.number().int().min(1).max(240).default(15),
  repetitionTarget: z.number().int().min(1).max(50).default(1),
  dueDate: z.string().nullable().default(null),
  hierarchyPosition: z.number().int().min(1).max(100).default(1),
  estimatedDifficulty: z.number().int().min(0).max(10).default(5),
  wearableRequirement: z.enum(WEARABLE_REQUIREMENTS).default('optional'),
  measurementConfiguration: measurementConfigSchema,
  assignNow: z.boolean().default(false)
})

export const assignExerciseSchema = z.object({
  exerciseId: idSchema,
  patientId: idSchema
})

export const pauseExerciseSchema = z.object({ exerciseId: idSchema })

export const updateHierarchySchema = z.object({
  planId: idSchema,
  order: z.array(z.object({ exerciseId: idSchema, position: z.number().int().min(1) })).min(1),
  confirmed: z.literal(true)
})

export const sessionFiltersSchema = z
  .object({
    search: z.string().max(120).optional(),
    patientId: z.string().optional(),
    clinicianId: z.string().optional(),
    exerciseId: z.string().optional(),
    exposureType: z.enum(EXPOSURE_TYPES).optional(),
    status: z.enum(SESSION_STATUSES).optional(),
    reviewStatus: z.enum(REVIEW_STATUSES).optional(),
    reflectionStatus: z.enum(REFLECTION_STATUSES).optional(),
    dataQuality: z.enum(DATA_QUALITY_LEVELS).optional(),
    wearableUsed: z.boolean().optional(),
    patientRequestedReview: z.boolean().optional(),
    rangeStart: z.string().optional(),
    rangeEnd: z.string().optional(),
    page: z.number().int().min(1).default(1),
    pageSize: z.number().int().min(1).max(100).default(12)
  })
  .default({ page: 1, pageSize: 12 })

export const markReviewedSchema = z.object({
  sessionId: idSchema,
  reviewStatus: z.enum(REVIEW_STATUSES).default('reviewed')
})

export const addAnnotationSchema = z.object({
  sessionId: idSchema,
  content: z.string().min(1, 'Enter a note.').max(2000),
  anchorElapsedSeconds: z.number().int().min(0).nullable().default(null),
  visibility: z.enum(NOTE_VISIBILITIES).default('clinical_team_only')
})

export const compareSessionsSchema = z.object({
  sessionIds: z.array(idSchema).min(2, 'Select at least two sessions.').max(5)
})

export const reviewQueueFiltersSchema = z
  .object({
    tab: z
      .enum(['all', 'sessions', 'reflections', 'messages', 'data_quality', 'consent'])
      .default('all'),
    clinicianId: z.string().optional(),
    patientId: z.string().optional(),
    exposureType: z.enum(EXPOSURE_TYPES).optional(),
    reviewStatus: z.enum(REVIEW_STATUSES).optional(),
    patientRequestedReview: z.boolean().optional()
  })
  .default({ tab: 'all' })

export const createNoteSchema = z.object({
  patientId: idSchema,
  sessionId: z.string().nullable().default(null),
  exerciseId: z.string().nullable().default(null),
  noteType: z.enum(NOTE_TYPES).default('session_review'),
  content: z.string().min(1, 'Enter a note.').max(4000),
  visibility: z.enum(NOTE_VISIBILITIES).default('clinical_team_only'),
  anchorElapsedSeconds: z.number().int().min(0).nullable().default(null)
})

export const updateNoteSchema = z.object({
  id: idSchema,
  content: z.string().min(1).max(4000),
  visibility: z.enum(NOTE_VISIBILITIES).optional()
})

export const sendMessageSchema = z.object({
  conversationId: idSchema,
  body: z.string().min(1, 'Enter a message.').max(4000),
  linkedSessionId: z.string().nullable().default(null),
  linkedExerciseId: z.string().nullable().default(null)
})

export const messageMarkReadSchema = z.object({ conversationId: idSchema })

export const resourceFiltersSchema = z
  .object({
    search: z.string().max(120).optional(),
    type: z.enum(RESOURCE_TYPES).optional(),
    audience: z.enum(['patient', 'clinician', 'team', 'mixed']).optional()
  })
  .default({})

export const importResourceSchema = z.object({
  title: z.string().min(2).max(160),
  description: z.string().max(1000).default(''),
  type: z.enum(RESOURCE_TYPES),
  audience: z.enum(['patient', 'clinician', 'team', 'mixed']).default('patient'),
  language: z.string().max(40).default('English')
})

export const assignResourceSchema = z.object({
  resourceId: idSchema,
  patientId: idSchema
})

export const reportOptionsSchema = z.object({
  type: z.enum(REPORT_TYPES),
  patientId: z.string().nullable().default(null),
  rangeStart: z.string().nullable().default(null),
  rangeEnd: z.string().nullable().default(null),
  exerciseId: z.string().nullable().default(null),
  includeReflection: z.boolean().default(true),
  includeSuds: z.boolean().default(true),
  includeEvents: z.boolean().default(true),
  includeHeartRate: z.boolean().default(true),
  includeHrv: z.boolean().default(false),
  includeDataQuality: z.boolean().default(true),
  includeClinicianNotes: z.boolean().default(true),
  includeLearningStatements: z.boolean().default(true)
})

export const updateRoleSchema = z.object({
  memberId: idSchema,
  role: z.enum(CLINICAL_ROLES)
})

export const setActiveSchema = z.object({
  memberId: idSchema,
  active: z.boolean()
})

export const settingsUpdateSchema = z.object({
  prototypeMode: z.boolean().optional(),
  useSimulatedPhysiologicalData: z.boolean().optional(),
  interfaceDensity: z.enum(['comfortable', 'compact']).optional(),
  textScale: z.number().min(0.85).max(1.4).optional(),
  reducedMotion: z.boolean().optional(),
  highContrast: z.boolean().optional(),
  chartPatternEnhancement: z.boolean().optional(),
  dataRetentionDays: z.number().int().min(30).max(3650).optional()
})

export const auditFiltersSchema = z
  .object({
    actorId: z.string().optional(),
    action: z.string().optional(),
    entityType: z.string().optional(),
    page: z.number().int().min(1).default(1),
    pageSize: z.number().int().min(1).max(100).default(25)
  })
  .default({ page: 1, pageSize: 25 })

export const notificationFiltersSchema = z
  .object({ unreadOnly: z.boolean().optional() })
  .default({})

export const globalSearchSchema = z.object({
  query: z.string().min(1).max(120)
})

export const idOnlySchema = z.object({ id: idSchema })
export const patientIdSchema = z.object({ patientId: idSchema })
export const sessionIdSchema = z.object({ sessionId: idSchema })
export const conversationIdSchema = z.object({ conversationId: idSchema })
export const openExternalSchema = z.object({ url: z.string().url() })
export const permissionSchema = z.enum(PERMISSIONS)

// Inferred request types
export type CredentialsInput = z.infer<typeof credentialsSchema>
export type TwoFactorInput = z.infer<typeof twoFactorSchema>
export type PatientFilters = z.infer<typeof patientFiltersSchema>
export type CreatePatientInput = z.infer<typeof createPatientSchema>
export type UpdatePatientInput = z.infer<typeof updatePatientSchema>
export type CreateExerciseInput = z.infer<typeof createExerciseSchema>
export type UpdateHierarchyInput = z.infer<typeof updateHierarchySchema>
export type SessionFilters = z.infer<typeof sessionFiltersSchema>
export type MarkReviewedInput = z.infer<typeof markReviewedSchema>
export type AddAnnotationInput = z.infer<typeof addAnnotationSchema>
export type CompareSessionsInput = z.infer<typeof compareSessionsSchema>
export type ReviewQueueFilters = z.infer<typeof reviewQueueFiltersSchema>
export type CreateNoteInput = z.infer<typeof createNoteSchema>
export type UpdateNoteInput = z.infer<typeof updateNoteSchema>
export type SendMessageInput = z.infer<typeof sendMessageSchema>
export type ResourceFilters = z.infer<typeof resourceFiltersSchema>
export type ImportResourceInput = z.infer<typeof importResourceSchema>
export type AssignResourceInput = z.infer<typeof assignResourceSchema>
export type ReportOptions = z.infer<typeof reportOptionsSchema>
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>
export type SetActiveInput = z.infer<typeof setActiveSchema>
export type SettingsUpdateInput = z.infer<typeof settingsUpdateSchema>
export type AuditFilters = z.infer<typeof auditFiltersSchema>
export type NotificationFilters = z.infer<typeof notificationFiltersSchema>
export type GlobalSearchInput = z.infer<typeof globalSearchSchema>
export type PaginatedMeta = { total: number; page: number; pageSize: number }
export type Paginated<T> = { items: T[]; meta: PaginatedMeta }
