import type { ClinicalRole } from './enums'

export interface AuthCredentials {
  email: string
  password: string
  organisationId: string
  rememberDevice: boolean
}

export interface AuthSessionUser {
  id: string
  firstName: string
  lastName: string
  title: string
  email: string
  role: ClinicalRole
  organisationId: string
  organisationName: string
  avatarUrl: string | null
}

export interface AuthSession {
  user: AuthSessionUser
  issuedAt: string
  expiresAt: string
  twoFactorVerified: boolean
}

export type AuthStage =
  | 'signed_out'
  | 'awaiting_two_factor'
  | 'authenticated'
  | 'session_expired'
  | 'account_disabled'
  | 'organisation_unavailable'

export interface AuthResult {
  stage: AuthStage
  session: AuthSession | null
  pendingUserId?: string
  message?: string
}

export interface OrganisationOption {
  id: string
  name: string
  available: boolean
}
