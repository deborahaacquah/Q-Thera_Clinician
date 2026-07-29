// Row → domain mappers. DB rows are snake_case; domain models are camelCase.

import type {
  AuditLog,
  Clinician,
  ClinicianNote,
  Conversation,
  ExposureExercise,
  ExposurePlan,
  ExposureSession,
  MeasurementConfiguration,
  Message,
  Notification,
  Patient,
  PhysiologicalSample,
  Reflection,
  Resource,
  SessionEvent,
  SudsRating
} from '@shared/domain/models'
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
  ResourceAudience,
  ResourceReviewState,
  ResourceType,
  ReviewStatus,
  SessionPhase,
  SessionStatus,
  SyncStatus,
  WearableRequirement,
  WearableStatus
} from '@shared/domain/enums'

/* eslint-disable @typescript-eslint/no-explicit-any */
const bool = (v: any): boolean => v === 1 || v === true || v === '1'
const num = (v: any): number => (v === null || v === undefined ? 0 : Number(v))
const numOrNull = (v: any): number | null => (v === null || v === undefined ? null : Number(v))
const str = (v: any): string => (v === null || v === undefined ? '' : String(v))
const strOrNull = (v: any): string | null => (v === null || v === undefined ? null : String(v))

export function mapClinician(r: any): Clinician {
  return {
    id: str(r.id),
    firstName: str(r.first_name),
    lastName: str(r.last_name),
    title: str(r.title),
    email: str(r.email),
    avatarUrl: strOrNull(r.avatar_url),
    role: str(r.role) as ClinicalRole,
    organisationId: str(r.organisation_id),
    assignedPatientCount: num(r.assigned_patient_count),
    status: str(r.status) as Clinician['status'],
    twoFactorEnabled: bool(r.two_factor_enabled)
  }
}

export function mapPatient(r: any): Patient {
  return {
    id: str(r.id),
    displayName: str(r.display_name),
    initials: str(r.initials),
    pronouns: str(r.pronouns),
    patientReference: str(r.patient_reference),
    assignedClinicianId: str(r.assigned_clinician_id),
    assignedClinicianName: str(r.assigned_clinician_name),
    treatmentFocus: str(r.treatment_focus),
    currentPlanId: strOrNull(r.current_plan_id),
    nextAppointmentAt: strOrNull(r.next_appointment_at),
    connectedAt: str(r.connected_at),
    status: str(r.status) as PatientStatus,
    consentStatus: str(r.consent_status) as ConsentStatus,
    wearableStatus: str(r.wearable_status) as WearableStatus,
    lastActivityAt: strOrNull(r.last_activity_at)
  }
}

export function mapPlan(r: any): ExposurePlan {
  return {
    id: str(r.id),
    patientId: str(r.patient_id),
    title: str(r.title),
    treatmentFocus: str(r.treatment_focus),
    agreedGoal: str(r.agreed_goal),
    currentHierarchyPosition: num(r.current_hierarchy_position),
    status: str(r.status) as PlanStatus,
    reviewDate: strOrNull(r.review_date),
    createdBy: str(r.created_by),
    createdAt: str(r.created_at),
    updatedAt: str(r.updated_at)
  }
}

function parseMeasurement(v: any): MeasurementConfiguration {
  const defaults: MeasurementConfiguration = {
    fearedPrediction: true,
    likelihoodBefore: true,
    preSessionSuds: true,
    midSessionSuds: true,
    eventMarkers: true,
    heartRate: true,
    hrv: false,
    signalQuality: true,
    postSessionSuds: true,
    likelihoodAfter: true,
    actualOutcome: true,
    learningReflection: true,
    safetyBehaviours: true,
    noteToClinician: true
  }
  try {
    return { ...defaults, ...(JSON.parse(str(v) || '{}') as Partial<MeasurementConfiguration>) }
  } catch {
    return defaults
  }
}

export function mapExercise(r: any): ExposureExercise {
  return {
    id: str(r.id),
    planId: strOrNull(r.plan_id),
    patientId: str(r.patient_id),
    title: str(r.title),
    exposureType: str(r.exposure_type) as ExposureType,
    goal: str(r.goal),
    description: str(r.description),
    patientInstructions: str(r.patient_instructions),
    clinicianInstructions: str(r.clinician_instructions),
    approvedBoundaries: str(r.approved_boundaries),
    stoppingGuidance: str(r.stopping_guidance),
    locationContext: str(r.location_context),
    suggestedDurationMinutes: num(r.suggested_duration_minutes),
    repetitionTarget: num(r.repetition_target),
    dueDate: strOrNull(r.due_date),
    hierarchyPosition: num(r.hierarchy_position),
    estimatedDifficulty: num(r.estimated_difficulty),
    wearableRequirement: str(r.wearable_requirement) as WearableRequirement,
    measurementConfiguration: parseMeasurement(r.measurement_configuration),
    status: str(r.status) as ExerciseStatus,
    assignedBy: str(r.assigned_by),
    assignedAt: strOrNull(r.assigned_at),
    attemptsCompleted: num(r.attempts_completed),
    lastAttemptAt: strOrNull(r.last_attempt_at)
  }
}

export function mapSession(r: any): ExposureSession {
  return {
    id: str(r.id),
    patientId: str(r.patient_id),
    patientName: str(r.patient_name),
    exerciseId: str(r.exercise_id),
    exerciseTitle: str(r.exercise_title),
    exposureType: str(r.exposure_type) as ExposureType,
    clinicianId: str(r.clinician_id),
    startedAt: str(r.started_at),
    endedAt: strOrNull(r.ended_at),
    durationSeconds: num(r.duration_seconds),
    status: str(r.status) as SessionStatus,
    completionReason: (strOrNull(r.completion_reason) as CompletionReason) ?? null,
    currentPhase: str(r.current_phase) as SessionPhase,
    predictionText: str(r.prediction_text),
    likelihoodBefore: numOrNull(r.likelihood_before),
    likelihoodAfter: numOrNull(r.likelihood_after),
    sudsStart: numOrNull(r.suds_start),
    sudsPeak: numOrNull(r.suds_peak),
    sudsEnd: numOrNull(r.suds_end),
    actualOutcome: str(r.actual_outcome),
    learningStatement: str(r.learning_statement),
    noteToClinician: str(r.note_to_clinician),
    reflectionStatus: str(r.reflection_status) as ReflectionStatus,
    reviewStatus: str(r.review_status) as ReviewStatus,
    reviewedBy: strOrNull(r.reviewed_by),
    reviewedAt: strOrNull(r.reviewed_at),
    wearableMode: str(r.wearable_mode) as WearableRequirement,
    dataSource: str(r.data_source) as DataSource,
    dataQuality: str(r.data_quality) as DataQuality,
    syncStatus: str(r.sync_status) as SyncStatus,
    patientRequestedReview: bool(r.patient_requested_review),
    isSimulated: bool(r.is_simulated),
    baselineHeartRate: numOrNull(r.baseline_heart_rate),
    peakHeartRate: numOrNull(r.peak_heart_rate),
    endingHeartRate: numOrNull(r.ending_heart_rate),
    markedEventCount: num(r.marked_event_count)
  }
}

export function mapEvent(r: any): SessionEvent {
  return {
    id: str(r.id),
    sessionId: str(r.session_id),
    eventType: str(r.event_type) as EventType,
    eventTime: str(r.event_time),
    elapsedSeconds: num(r.elapsed_seconds),
    sudsValue: numOrNull(r.suds_value),
    note: str(r.note),
    source: str(r.source) as DataSource
  }
}

export function mapSuds(r: any): SudsRating {
  return {
    id: str(r.id),
    sessionId: str(r.session_id),
    value: num(r.value),
    phase: str(r.phase) as SessionPhase,
    recordedAt: str(r.recorded_at),
    elapsedSeconds: num(r.elapsed_seconds),
    source: str(r.source) as DataSource
  }
}

export function mapPhysiological(r: any): PhysiologicalSample {
  return {
    id: str(r.id),
    sessionId: str(r.session_id),
    recordedAt: str(r.recorded_at),
    elapsedSeconds: num(r.elapsed_seconds),
    heartRate: numOrNull(r.heart_rate),
    hrvMetricName: strOrNull(r.hrv_metric_name),
    hrvValue: numOrNull(r.hrv_value),
    signalQuality: str(r.signal_quality) as DataQuality,
    recordingCondition: str(r.recording_condition),
    dataSource: str(r.data_source) as DataSource,
    isSimulated: bool(r.is_simulated)
  }
}

export function mapReflection(r: any): Reflection {
  return {
    id: str(r.id),
    sessionId: str(r.session_id),
    actualOutcome: str(r.actual_outcome),
    fearedOutcomeOccurred: r.feared_outcome_occurred === null ? null : bool(r.feared_outcome_occurred),
    likelihoodAfter: numOrNull(r.likelihood_after),
    postSessionSuds: numOrNull(r.post_session_suds),
    learning: str(r.learning),
    safetyBehaviours: str(r.safety_behaviours),
    noteToClinician: str(r.note_to_clinician),
    submittedAt: strOrNull(r.submitted_at),
    status: str(r.status) as ReflectionStatus
  }
}

export function mapNote(r: any): ClinicianNote {
  return {
    id: str(r.id),
    patientId: str(r.patient_id),
    sessionId: strOrNull(r.session_id),
    exerciseId: strOrNull(r.exercise_id),
    authorId: str(r.author_id),
    authorName: str(r.author_name),
    noteType: str(r.note_type) as NoteType,
    content: str(r.content),
    visibility: str(r.visibility) as NoteVisibility,
    anchorElapsedSeconds: numOrNull(r.anchor_elapsed_seconds),
    createdAt: str(r.created_at),
    updatedAt: str(r.updated_at),
    version: num(r.version)
  }
}

export function mapConversation(r: any): Conversation {
  return {
    id: str(r.id),
    patientId: str(r.patient_id),
    patientName: str(r.patient_name),
    patientInitials: str(r.patient_initials),
    treatmentFocus: str(r.treatment_focus),
    lastMessagePreview: str(r.last_message_preview),
    lastMessageAt: str(r.last_message_at),
    unreadCount: num(r.unread_count)
  }
}

export function mapMessage(r: any): Message {
  return {
    id: str(r.id),
    conversationId: str(r.conversation_id),
    senderId: str(r.sender_id),
    senderName: str(r.sender_name),
    receiverId: str(r.receiver_id),
    isFromClinician: bool(r.is_from_clinician),
    body: str(r.body),
    createdAt: str(r.created_at),
    readAt: strOrNull(r.read_at),
    linkedSessionId: strOrNull(r.linked_session_id),
    linkedExerciseId: strOrNull(r.linked_exercise_id),
    status: str(r.status) as MessageStatus
  }
}

export function mapResource(r: any): Resource {
  return {
    id: str(r.id),
    title: str(r.title),
    description: str(r.description),
    type: str(r.type) as ResourceType,
    audience: str(r.audience) as ResourceAudience,
    language: str(r.language),
    estimatedDuration: str(r.estimated_duration),
    author: str(r.author),
    reviewStatus: str(r.review_status) as ResourceReviewState,
    fileReference: strOrNull(r.file_reference),
    format: str(r.format),
    createdAt: str(r.created_at),
    updatedAt: str(r.updated_at),
    assignedPatientCount: num(r.assigned_patient_count)
  }
}

export function mapNotification(r: any): Notification {
  return {
    id: str(r.id),
    userId: str(r.user_id),
    type: str(r.type) as NotificationType,
    title: str(r.title),
    message: str(r.message),
    relatedEntityType: strOrNull(r.related_entity_type),
    relatedEntityId: strOrNull(r.related_entity_id),
    createdAt: str(r.created_at),
    readAt: strOrNull(r.read_at)
  }
}

export function mapAudit(r: any): AuditLog {
  return {
    id: str(r.id),
    actorId: str(r.actor_id),
    actorName: str(r.actor_name),
    action: str(r.action),
    entityType: str(r.entity_type),
    entityId: strOrNull(r.entity_id),
    timestamp: str(r.timestamp),
    metadata: str(r.metadata),
    result: str(r.result) as AuditLog['result']
  }
}
