// The single typed surface bridged to the renderer as `window.qthera`.
// Every method returns an IpcResult so failures are values, not thrown errors.

import type { IpcResult } from './result'
import type {
  ApplicationSettings,
  AuditLog,
  ClinicianNote,
  Conversation,
  ExposureExercise,
  ExposurePlan,
  ExposureSession,
  Message,
  Notification,
  OverviewSummary,
  Patient,
  PatientAnalytics,
  Report,
  Resource,
  SessionDetailBundle,
  TeamMember
} from '../domain/models'
import type { AuthResult, AuthSession, OrganisationOption } from '../domain/auth'
import type {
  AddAnnotationInput,
  AssignResourceInput,
  AuditFilters,
  CompareSessionsInput,
  CreateExerciseInput,
  CreateNoteInput,
  CreatePatientInput,
  CredentialsInput,
  GlobalSearchInput,
  ImportResourceInput,
  MarkReviewedInput,
  Paginated,
  PatientFilters,
  ReportOptions,
  ResourceFilters,
  ReviewQueueFilters,
  SendMessageInput,
  SessionFilters,
  SettingsUpdateInput,
  UpdateHierarchyInput,
  UpdateNoteInput,
  UpdatePatientInput,
  UpdateRoleInput
} from '../validation/schemas'

export interface ReviewQueueItem {
  id: string
  itemType: 'session' | 'reflection' | 'message' | 'data_quality' | 'consent'
  patientId: string
  patientName: string
  patientInitials: string
  exerciseTitle: string
  sessionId: string | null
  date: string
  sessionStatus: string | null
  patientNote: string
  reflectionStatus: string
  dataSource: string
  dataQuality: string
  assignedClinician: string
  reviewStatus: string
  reasons: string[]
  patientRequestedReview: boolean
}

export interface GlobalSearchResults {
  patients: Array<{ id: string; label: string; sublabel: string }>
  sessions: Array<{ id: string; label: string; sublabel: string }>
  exercises: Array<{ id: string; label: string; sublabel: string; patientId: string }>
  resources: Array<{ id: string; label: string; sublabel: string }>
}

export interface ReportPreview {
  title: string
  generatedAt: string
  containsSimulated: boolean
  sections: Array<{ heading: string; rows: Array<{ label: string; value: string }> }>
  narrative: string[]
}

export interface ExportResult {
  savedPath: string | null
  cancelled: boolean
}

export interface QTheraApi {
  auth: {
    listOrganisations(): Promise<IpcResult<OrganisationOption[]>>
    signIn(input: CredentialsInput): Promise<IpcResult<AuthResult>>
    verifyTwoFactor(input: { pendingUserId: string; code: string }): Promise<IpcResult<AuthResult>>
    signOut(): Promise<IpcResult<{ signedOut: true }>>
    getSession(): Promise<IpcResult<AuthSession | null>>
    requestPasswordReset(input: { email: string }): Promise<IpcResult<{ requested: true }>>
  }
  patients: {
    list(filters?: PatientFilters): Promise<IpcResult<Paginated<Patient>>>
    getById(id: string): Promise<IpcResult<Patient>>
    create(input: CreatePatientInput): Promise<IpcResult<Patient>>
    update(input: UpdatePatientInput): Promise<IpcResult<Patient>>
  }
  plans: {
    getForPatient(patientId: string): Promise<IpcResult<{ plan: ExposurePlan | null; exercises: ExposureExercise[] }>>
    updateHierarchy(input: UpdateHierarchyInput): Promise<IpcResult<ExposureExercise[]>>
  }
  exercises: {
    listForPatient(patientId: string): Promise<IpcResult<ExposureExercise[]>>
    getById(id: string): Promise<IpcResult<ExposureExercise>>
    create(input: CreateExerciseInput): Promise<IpcResult<ExposureExercise>>
    assign(input: { exerciseId: string; patientId: string }): Promise<IpcResult<ExposureExercise>>
    pause(input: { exerciseId: string }): Promise<IpcResult<ExposureExercise>>
  }
  sessions: {
    list(filters?: SessionFilters): Promise<IpcResult<Paginated<ExposureSession>>>
    getById(id: string): Promise<IpcResult<ExposureSession>>
    getDetail(id: string): Promise<IpcResult<SessionDetailBundle>>
    markReviewed(input: MarkReviewedInput): Promise<IpcResult<ExposureSession>>
    addAnnotation(input: AddAnnotationInput): Promise<IpcResult<ClinicianNote>>
    compare(input: CompareSessionsInput): Promise<IpcResult<SessionDetailBundle[]>>
  }
  reviewQueue: {
    list(filters?: ReviewQueueFilters): Promise<IpcResult<ReviewQueueItem[]>>
  }
  analytics: {
    forPatient(patientId: string): Promise<IpcResult<PatientAnalytics>>
    overview(): Promise<IpcResult<OverviewSummary>>
  }
  notes: {
    create(input: CreateNoteInput): Promise<IpcResult<ClinicianNote>>
    update(input: UpdateNoteInput): Promise<IpcResult<ClinicianNote>>
    listForPatient(patientId: string): Promise<IpcResult<ClinicianNote[]>>
  }
  messages: {
    listConversations(): Promise<IpcResult<Conversation[]>>
    list(conversationId: string): Promise<IpcResult<Message[]>>
    send(input: SendMessageInput): Promise<IpcResult<Message>>
    markRead(input: { conversationId: string }): Promise<IpcResult<{ conversationId: string }>>
  }
  resources: {
    list(filters?: ResourceFilters): Promise<IpcResult<Resource[]>>
    importFile(input: ImportResourceInput): Promise<IpcResult<Resource>>
    assign(input: AssignResourceInput): Promise<IpcResult<{ assigned: true }>>
  }
  reports: {
    generatePreview(input: ReportOptions): Promise<IpcResult<ReportPreview>>
    exportPdf(input: ReportOptions): Promise<IpcResult<ExportResult & { report: Report }>>
  }
  notifications: {
    list(input?: { unreadOnly?: boolean }): Promise<IpcResult<Notification[]>>
    markRead(input: { id: string }): Promise<IpcResult<{ id: string }>>
    markAllRead(): Promise<IpcResult<{ updated: number }>>
  }
  team: {
    list(): Promise<IpcResult<TeamMember[]>>
    updateRole(input: UpdateRoleInput): Promise<IpcResult<TeamMember>>
    setActive(input: { memberId: string; active: boolean }): Promise<IpcResult<TeamMember>>
  }
  settings: {
    get(): Promise<IpcResult<ApplicationSettings>>
    update(input: SettingsUpdateInput): Promise<IpcResult<ApplicationSettings>>
  }
  audit: {
    list(filters?: AuditFilters): Promise<IpcResult<Paginated<AuditLog>>>
  }
  search: {
    global(input: GlobalSearchInput): Promise<IpcResult<GlobalSearchResults>>
  }
  system: {
    openExternal(input: { url: string }): Promise<IpcResult<{ opened: boolean }>>
  }
}
