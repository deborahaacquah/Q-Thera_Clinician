import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from '../services/client'
import type {
  AddAnnotationInput,
  AssignResourceInput,
  AuditFilters,
  CompareSessionsInput,
  CreateExerciseInput,
  CreateNoteInput,
  CreatePatientInput,
  PatientFilters,
  ReportOptions,
  ResourceFilters,
  ReviewQueueFilters,
  SendMessageInput,
  SessionFilters,
  SettingsUpdateInput,
  UpdateHierarchyInput,
  UpdateNoteInput,
  UpdateRoleInput
} from '@shared/validation/schemas'

/* ------------------------------ queries ------------------------------ */
export const useOverview = () =>
  useQuery({ queryKey: ['overview'], queryFn: () => unwrap(api().analytics.overview()) })

export const usePatients = (filters: PatientFilters) =>
  useQuery({ queryKey: ['patients', filters], queryFn: () => unwrap(api().patients.list(filters)) })

export const usePatient = (id: string | undefined) =>
  useQuery({
    queryKey: ['patient', id],
    queryFn: () => unwrap(api().patients.getById(id as string)),
    enabled: Boolean(id)
  })

export const usePlan = (patientId: string | undefined) =>
  useQuery({
    queryKey: ['plan', patientId],
    queryFn: () => unwrap(api().plans.getForPatient(patientId as string)),
    enabled: Boolean(patientId)
  })

export const usePatientAnalytics = (patientId: string | undefined) =>
  useQuery({
    queryKey: ['analytics', patientId],
    queryFn: () => unwrap(api().analytics.forPatient(patientId as string)),
    enabled: Boolean(patientId)
  })

export const useSessions = (filters: SessionFilters) =>
  useQuery({ queryKey: ['sessions', filters], queryFn: () => unwrap(api().sessions.list(filters)) })

export const useSessionDetail = (id: string | undefined) =>
  useQuery({
    queryKey: ['session-detail', id],
    queryFn: () => unwrap(api().sessions.getDetail(id as string)),
    enabled: Boolean(id)
  })

export const useCompareSessions = (input: CompareSessionsInput, enabled: boolean) =>
  useQuery({
    queryKey: ['compare', input.sessionIds],
    queryFn: () => unwrap(api().sessions.compare(input)),
    enabled
  })

export const useReviewQueue = (filters: ReviewQueueFilters) =>
  useQuery({ queryKey: ['review-queue', filters], queryFn: () => unwrap(api().reviewQueue.list(filters)) })

export const useNotes = (patientId: string | undefined) =>
  useQuery({
    queryKey: ['notes', patientId],
    queryFn: () => unwrap(api().notes.listForPatient(patientId as string)),
    enabled: Boolean(patientId)
  })

export const useConversations = () =>
  useQuery({ queryKey: ['conversations'], queryFn: () => unwrap(api().messages.listConversations()) })

export const useMessages = (conversationId: string | undefined) =>
  useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => unwrap(api().messages.list(conversationId as string)),
    enabled: Boolean(conversationId)
  })

export const useResources = (filters: ResourceFilters) =>
  useQuery({ queryKey: ['resources', filters], queryFn: () => unwrap(api().resources.list(filters)) })

export const useNotifications = (unreadOnly = false) =>
  useQuery({
    queryKey: ['notifications', unreadOnly],
    queryFn: () => unwrap(api().notifications.list({ unreadOnly }))
  })

export const useTeam = () => useQuery({ queryKey: ['team'], queryFn: () => unwrap(api().team.list()) })

export const useAudit = (filters: AuditFilters) =>
  useQuery({ queryKey: ['audit', filters], queryFn: () => unwrap(api().audit.list(filters)) })

export const useExercises = (patientId: string | undefined) =>
  useQuery({
    queryKey: ['exercises', patientId],
    queryFn: () => unwrap(api().exercises.listForPatient(patientId as string)),
    enabled: Boolean(patientId)
  })

/* ----------------------------- mutations ----------------------------- */
export const useCreatePatient = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CreatePatientInput) => unwrap(api().patients.create(input)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['patients'] })
  })
}

export const useCreateExercise = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateExerciseInput) => unwrap(api().exercises.create(input)),
    onSuccess: (_d, input) => {
      qc.invalidateQueries({ queryKey: ['exercises', input.patientId] })
      qc.invalidateQueries({ queryKey: ['plan', input.patientId] })
    }
  })
}

export const useUpdateHierarchy = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: UpdateHierarchyInput) => unwrap(api().plans.updateHierarchy(input)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['plan'] })
  })
}

export const useMarkReviewed = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (sessionId: string) => unwrap(api().sessions.markReviewed({ sessionId, reviewStatus: 'reviewed' })),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sessions'] })
      qc.invalidateQueries({ queryKey: ['review-queue'] })
      qc.invalidateQueries({ queryKey: ['session-detail'] })
      qc.invalidateQueries({ queryKey: ['overview'] })
    }
  })
}

export const useAddAnnotation = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: AddAnnotationInput) => unwrap(api().sessions.addAnnotation(input)),
    onSuccess: (_d, input) => qc.invalidateQueries({ queryKey: ['session-detail', input.sessionId] })
  })
}

export const useCreateNote = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateNoteInput) => unwrap(api().notes.create(input)),
    onSuccess: (_d, input) => qc.invalidateQueries({ queryKey: ['notes', input.patientId] })
  })
}

export const useUpdateNote = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: UpdateNoteInput) => unwrap(api().notes.update(input)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notes'] })
  })
}

export const useSendMessage = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: SendMessageInput) => unwrap(api().messages.send(input)),
    onSuccess: (_d, input) => {
      qc.invalidateQueries({ queryKey: ['messages', input.conversationId] })
      qc.invalidateQueries({ queryKey: ['conversations'] })
    }
  })
}

export const useAssignResource = () =>
  useMutation({ mutationFn: (input: AssignResourceInput) => unwrap(api().resources.assign(input)) })

export const useUpdateRole = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: UpdateRoleInput) => unwrap(api().team.updateRole(input)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['team'] })
  })
}

export const useSetMemberActive = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: { memberId: string; active: boolean }) => unwrap(api().team.setActive(input)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['team'] })
  })
}

export const useUpdateSettings = () =>
  useMutation({ mutationFn: (input: SettingsUpdateInput) => unwrap(api().settings.update(input)) })

export const useReportPreview = () =>
  useMutation({ mutationFn: (input: ReportOptions) => unwrap(api().reports.generatePreview(input)) })

export const useExportReport = () =>
  useMutation({ mutationFn: (input: ReportOptions) => unwrap(api().reports.exportPdf(input)) })

export const useMarkNotificationRead = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => unwrap(api().notifications.markRead({ id })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] })
  })
}

export const useMarkAllNotificationsRead = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => unwrap(api().notifications.markAllRead()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] })
  })
}
