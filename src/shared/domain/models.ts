// Q-Thera shared domain models.
// Plain data shapes used as IPC DTOs and renderer view models. Timestamps are
// ISO-8601 strings so they cross the IPC boundary cleanly.

import type {
  ClinicalRole,
  CompletionReason,
  ConsentStatus,
  DataQuality,
  DataSource,
  EventType,
  ExerciseStatus,
  ExposureType,
  MessageStatus,
  NoteType,
  NoteVisibility,
  NotificationType,
  PatientStatus,
  PlanStatus,
  ReflectionStatus,
  ReportType,
  ResourceAudience,
  ResourceReviewState,
  ResourceType,
  ReviewStatus,
  SessionPhase,
  SessionStatus,
  SyncStatus,
  WearableRequirement,
  WearableStatus
} from './enums'

export interface Organisation {
  id: string
  name: string
  clinicName: string
  address: string
  contactEmail: string
  supportInformation: string
  timezone: string
  privacyConfiguration: string
}

export interface Clinician {
  id: string
  firstName: string
  lastName: string
  title: string
  email: string
  avatarUrl: string | null
  role: ClinicalRole
  organisationId: string
  assignedPatientCount: number
  status: 'active' | 'invited' | 'disabled'
  twoFactorEnabled: boolean
}

export interface Patient {
  id: string
  displayName: string
  initials: string
  pronouns: string
  patientReference: string
  assignedClinicianId: string
  assignedClinicianName: string
  treatmentFocus: string
  currentPlanId: string | null
  nextAppointmentAt: string | null
  connectedAt: string
  status: PatientStatus
  consentStatus: ConsentStatus
  wearableStatus: WearableStatus
  lastActivityAt: string | null
}

export interface ExposurePlan {
  id: string
  patientId: string
  title: string
  treatmentFocus: string
  agreedGoal: string
  currentHierarchyPosition: number
  status: PlanStatus
  reviewDate: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface ExposureExercise {
  id: string
  planId: string | null
  patientId: string
  title: string
  exposureType: ExposureType
  goal: string
  description: string
  patientInstructions: string
  clinicianInstructions: string
  approvedBoundaries: string
  stoppingGuidance: string
  locationContext: string
  suggestedDurationMinutes: number
  repetitionTarget: number
  dueDate: string | null
  hierarchyPosition: number
  estimatedDifficulty: number
  wearableRequirement: WearableRequirement
  measurementConfiguration: MeasurementConfiguration
  status: ExerciseStatus
  assignedBy: string
  assignedAt: string | null
  attemptsCompleted: number
  lastAttemptAt: string | null
}

export interface MeasurementConfiguration {
  fearedPrediction: boolean
  likelihoodBefore: boolean
  preSessionSuds: boolean
  midSessionSuds: boolean
  eventMarkers: boolean
  heartRate: boolean
  hrv: boolean
  signalQuality: boolean
  postSessionSuds: boolean
  likelihoodAfter: boolean
  actualOutcome: boolean
  learningReflection: boolean
  safetyBehaviours: boolean
  noteToClinician: boolean
}

export interface ExposureSession {
  id: string
  patientId: string
  patientName: string
  exerciseId: string
  exerciseTitle: string
  exposureType: ExposureType
  clinicianId: string
  startedAt: string
  endedAt: string | null
  durationSeconds: number
  status: SessionStatus
  completionReason: CompletionReason | null
  currentPhase: SessionPhase
  predictionText: string
  likelihoodBefore: number | null
  likelihoodAfter: number | null
  sudsStart: number | null
  sudsPeak: number | null
  sudsEnd: number | null
  actualOutcome: string
  learningStatement: string
  noteToClinician: string
  reflectionStatus: ReflectionStatus
  reviewStatus: ReviewStatus
  reviewedBy: string | null
  reviewedAt: string | null
  wearableMode: WearableRequirement
  dataSource: DataSource
  dataQuality: DataQuality
  syncStatus: SyncStatus
  patientRequestedReview: boolean
  isSimulated: boolean
  baselineHeartRate: number | null
  peakHeartRate: number | null
  endingHeartRate: number | null
  markedEventCount: number
}

export interface SessionEvent {
  id: string
  sessionId: string
  eventType: EventType
  eventTime: string
  elapsedSeconds: number
  sudsValue: number | null
  note: string
  source: DataSource
}

export interface SudsRating {
  id: string
  sessionId: string
  value: number
  phase: SessionPhase
  recordedAt: string
  elapsedSeconds: number
  source: DataSource
}

export interface PhysiologicalSample {
  id: string
  sessionId: string
  recordedAt: string
  elapsedSeconds: number
  heartRate: number | null
  hrvMetricName: string | null
  hrvValue: number | null
  signalQuality: DataQuality
  recordingCondition: string
  dataSource: DataSource
  isSimulated: boolean
}

export interface Reflection {
  id: string
  sessionId: string
  actualOutcome: string
  fearedOutcomeOccurred: boolean | null
  likelihoodAfter: number | null
  postSessionSuds: number | null
  learning: string
  safetyBehaviours: string
  noteToClinician: string
  submittedAt: string | null
  status: ReflectionStatus
}

export interface SafetyBehaviour {
  id: string
  sessionId: string
  description: string
  frequency: string
  source: DataSource
}

export interface ClinicianNote {
  id: string
  patientId: string
  sessionId: string | null
  exerciseId: string | null
  authorId: string
  authorName: string
  noteType: NoteType
  content: string
  visibility: NoteVisibility
  anchorElapsedSeconds: number | null
  createdAt: string
  updatedAt: string
  version: number
}

export interface Message {
  id: string
  conversationId: string
  senderId: string
  senderName: string
  receiverId: string
  isFromClinician: boolean
  body: string
  createdAt: string
  readAt: string | null
  linkedSessionId: string | null
  linkedExerciseId: string | null
  status: MessageStatus
}

export interface Conversation {
  id: string
  patientId: string
  patientName: string
  patientInitials: string
  treatmentFocus: string
  lastMessagePreview: string
  lastMessageAt: string
  unreadCount: number
}

export interface Resource {
  id: string
  title: string
  description: string
  type: ResourceType
  audience: ResourceAudience
  language: string
  estimatedDuration: string
  author: string
  reviewStatus: ResourceReviewState
  fileReference: string | null
  format: string
  createdAt: string
  updatedAt: string
  assignedPatientCount: number
}

export interface Notification {
  id: string
  userId: string
  type: NotificationType
  title: string
  message: string
  relatedEntityType: string | null
  relatedEntityId: string | null
  createdAt: string
  readAt: string | null
}

export interface AuditLog {
  id: string
  actorId: string
  actorName: string
  action: string
  entityType: string
  entityId: string | null
  timestamp: string
  metadata: string
  result: 'success' | 'denied' | 'error'
}

export interface TeamMember extends Clinician {
  assignedPatients: string[]
  lastActiveAt: string | null
  temporaryAccessUntil: string | null
}

export interface Report {
  id: string
  type: ReportType
  title: string
  patientId: string | null
  patientName: string | null
  generatedBy: string
  generatedAt: string
  rangeStart: string | null
  rangeEnd: string | null
  containsSimulated: boolean
  fileReference: string | null
}

export interface ApplicationSettings {
  prototypeMode: boolean
  useSimulatedPhysiologicalData: boolean
  interfaceDensity: 'comfortable' | 'compact'
  textScale: number
  reducedMotion: boolean
  highContrast: boolean
  chartPatternEnhancement: boolean
  notificationPreferences: Record<NotificationType, boolean>
  dataRetentionDays: number
}

// A composed bundle for the detailed session-review screen.
export interface SessionDetailBundle {
  session: ExposureSession
  exercise: ExposureExercise | null
  events: SessionEvent[]
  suds: SudsRating[]
  physiological: PhysiologicalSample[]
  reflection: Reflection | null
  safetyBehaviours: SafetyBehaviour[]
  notes: ClinicianNote[]
  phaseBands: PhaseBand[]
}

export interface PhaseBand {
  phase: SessionPhase
  startSeconds: number
  endSeconds: number
}

// Aggregated, patient-scoped analytics — descriptive only, never a score/rank.
export interface PatientAnalytics {
  patientId: string
  exercisesAssigned: number
  exercisesCompleted: number
  repeatedAttempts: number
  totalTimeEngagedSeconds: number
  reflectionsCompleted: number
  sessionsEndedEarly: number
  patientRequestedReviews: number
  sessionsWithWearableData: number
  likelihoodTrend: Array<{ label: string; before: number | null; after: number | null }>
  sudsTrend: Array<{ label: string; start: number | null; peak: number | null; end: number | null }>
  durationTrend: Array<{ label: string; seconds: number }>
  descriptivePatterns: string[]
}

export interface OverviewSummary {
  activePatients: number
  sessionsCompletedThisWeek: number
  sessionsAwaitingReview: number
  reflectionsAwaitingResponse: number
  exercisesDueThisWeek: number
  recentActivity: Array<{ id: string; text: string; at: string; kind: string }>
  attentionItems: Array<{ id: string; text: string; kind: string }>
  upcomingAppointments: Array<{
    patientId: string
    patientName: string
    initials: string
    at: string
    sessionsAwaitingReview: number
  }>
  practiceOverview: {
    assignedExercises: number
    completedExercises: number
    repeatedAttempts: number
    reflectionCompletionRate: number
    totalTimeEngagedSeconds: number
    sessionsEndedEarly: number
  }
}
