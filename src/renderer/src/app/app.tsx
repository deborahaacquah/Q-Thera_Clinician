import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuthStore } from '../stores/auth-store'
import { useSettingsStore } from '../stores/settings-store'
import { AppShell } from '../layouts/app-shell'
import { SignInPage } from '../features/auth/sign-in'
import { OverviewPage } from '../features/overview/overview'
import { SessionDetailPage } from '../features/sessions/session-detail'
import { ThreeLayerReviewPage } from '../features/sessions/three-layer-review'
import { SessionsListPage } from '../features/sessions/sessions-list'
import { CompareSessionsPage } from '../features/sessions/compare-sessions'
import { ReviewQueuePage } from '../features/review-queue/review-queue'
import { NotificationsPage } from '../features/notifications/notifications'
import { PatientsListPage } from '../features/patients/patients-list'
import { PatientProfilePage } from '../features/patients/patient-profile'
import { ExposurePlanPage } from '../features/exposure-plans/exposure-plan'
import { ExposurePlansIndexPage } from '../features/exposure-plans/exposure-plans-index'
import { ExerciseWizardPage } from '../features/exercises/exercise-wizard'
import { MessagesPage } from '../features/messages/messages'
import { ResourcesPage } from '../features/resources/resources'
import { ReportsPage } from '../features/reports/reports'
import { TeamPage } from '../features/team/team'
import { SettingsPage } from '../features/settings/settings'
import { AnalyticsIndexPage } from '../features/analytics/analytics-index'
import { PatientAnalyticsPage } from '../features/analytics/patient-analytics'
import { QTheraLogo } from '../components/common/logo'

function FullScreenLoader() {
  return (
    <div className="flex h-screen items-center justify-center bg-surface-canvas">
      <div className="flex flex-col items-center gap-3">
        <div className="animate-pulse">
          <QTheraLogo size={48} />
        </div>
        <p className="text-sm text-ink-secondary">Loading Q-Thera Clinician…</p>
      </div>
    </div>
  )
}

export function App() {
  const { session, loading, refresh } = useAuthStore()
  const loadSettings = useSettingsStore((s) => s.load)
  const location = useLocation()

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    if (session) void loadSettings()
  }, [session, loadSettings])

  if (loading) return <FullScreenLoader />

  if (!session) {
    return (
      <Routes>
        <Route path="/login" element={<SignInPage />} />
        <Route path="*" element={<Navigate to="/login" replace state={{ from: location.pathname }} />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/overview" replace />} />
      <Route element={<AppShell />}>
        <Route path="/" element={<Navigate to="/overview" replace />} />
        <Route path="/overview" element={<OverviewPage />} />
        <Route path="/review-queue" element={<ReviewQueuePage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/patients" element={<PatientsListPage />} />
        <Route path="/patients/:patientId" element={<PatientProfilePage />} />
        <Route path="/patients/:patientId/exposure-plan" element={<ExposurePlanPage />} />
        <Route path="/patients/:patientId/exercises/new" element={<ExerciseWizardPage />} />
        <Route path="/patients/:patientId/analytics" element={<PatientAnalyticsPage />} />
        <Route path="/patients/:patientId/compare-sessions" element={<CompareSessionsPage />} />
        <Route path="/exposure-plans" element={<ExposurePlansIndexPage />} />
        <Route path="/analytics" element={<AnalyticsIndexPage />} />
        <Route path="/sessions" element={<SessionsListPage />} />
        <Route path="/sessions/:sessionId" element={<SessionDetailPage />} />
        <Route path="/sessions/:sessionId/three-layer-review" element={<ThreeLayerReviewPage />} />
        <Route path="/messages" element={<MessagesPage />} />
        <Route path="/resources" element={<ResourcesPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/team" element={<TeamPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/overview" replace />} />
      </Route>
    </Routes>
  )
}
