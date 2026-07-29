import type { AppContext } from './app-context'
import type { AuthResult, AuthSession, OrganisationOption } from '@shared/domain/auth'
import type { CredentialsInput, TwoFactorInput } from '@shared/validation/schemas'
import { DEMO, SESSION_TTL_MINUTES } from '@shared/constants'
import { verifyPassword } from '../security/password'
import { nowIso } from '../database/ids'

// Prototype authentication. A real deployment would delegate identity to an
// external provider (OIDC/SAML) — see README "Backend integration points".
// The pending-two-factor state is held in the main process only.
const pendingTwoFactor = new Map<string, { userId: string; expires: number }>()

export function listOrganisations(ctx: AppContext): OrganisationOption[] {
  return ctx.db
    .all<{ id: string; name: string; available: number }>(
      'SELECT id, name, available FROM organisations ORDER BY available DESC, name ASC'
    )
    .map((r) => ({ id: r.id, name: r.name, available: r.available === 1 }))
}

export function signIn(ctx: AppContext, input: CredentialsInput): AuthResult {
  const org = ctx.db.get<{ available: number }>('SELECT available FROM organisations WHERE id = :id', {
    ':id': input.organisationId
  })
  if (!org) {
    return { stage: 'organisation_unavailable', session: null, message: 'Organisation not found.' }
  }
  if (org.available !== 1) {
    return {
      stage: 'organisation_unavailable',
      session: null,
      message: 'This organisation is currently unavailable in the prototype.'
    }
  }
  const clinician = ctx.repos.admin.getClinicianByEmail(input.email)
  if (!clinician || !verifyPassword(input.password, clinician.passwordHash)) {
    return { stage: 'signed_out', session: null, message: 'Invalid email or password.' }
  }
  if (clinician.status === 'disabled') {
    return { stage: 'account_disabled', session: null, message: 'This account has been disabled.' }
  }
  if (clinician.organisationId !== input.organisationId) {
    return {
      stage: 'organisation_unavailable',
      session: null,
      message: 'This account is not a member of the selected organisation.'
    }
  }

  if (clinician.twoFactorEnabled) {
    const token = `2fa-${clinician.id}`
    pendingTwoFactor.set(token, { userId: clinician.id, expires: Date.now() + 5 * 60000 })
    return { stage: 'awaiting_two_factor', session: null, pendingUserId: token }
  }
  return finaliseSession(ctx, clinician.id, true)
}

export function verifyTwoFactor(ctx: AppContext, input: TwoFactorInput): AuthResult {
  const pending = pendingTwoFactor.get(input.pendingUserId)
  if (!pending || pending.expires < Date.now()) {
    pendingTwoFactor.delete(input.pendingUserId)
    return { stage: 'session_expired', session: null, message: 'Verification timed out. Please sign in again.' }
  }
  if (input.code !== DEMO.twoFactorCode) {
    return { stage: 'awaiting_two_factor', session: null, pendingUserId: input.pendingUserId, message: 'Incorrect verification code.' }
  }
  pendingTwoFactor.delete(input.pendingUserId)
  return finaliseSession(ctx, pending.userId, true)
}

function finaliseSession(ctx: AppContext, clinicianId: string, twoFactorVerified: boolean): AuthResult {
  const clinician = ctx.repos.admin.getClinicianById(clinicianId)
  if (!clinician) return { stage: 'signed_out', session: null, message: 'Account not found.' }
  const org = ctx.db.get<{ name: string }>('SELECT name FROM organisations WHERE id = :id', {
    ':id': clinician.organisationId
  })
  const now = new Date()
  const session: AuthSession = {
    user: {
      id: clinician.id,
      firstName: clinician.firstName,
      lastName: clinician.lastName,
      title: clinician.title,
      email: clinician.email,
      role: clinician.role,
      organisationId: clinician.organisationId,
      organisationName: org?.name ?? '',
      avatarUrl: clinician.avatarUrl
    },
    issuedAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + SESSION_TTL_MINUTES * 60000).toISOString(),
    twoFactorVerified
  }
  ctx.session = session
  ctx.db.run('UPDATE clinicians SET last_active_at = :now WHERE id = :id', { ':now': nowIso(), ':id': clinician.id })
  ctx.repos.admin.addAudit(clinician.id, 'auth.sign_in', 'clinician', clinician.id, 'success')
  return { stage: 'authenticated', session }
}

export function getSession(ctx: AppContext): AuthSession | null {
  if (!ctx.session) return null
  if (new Date(ctx.session.expiresAt).getTime() < Date.now()) {
    ctx.session = null
    return null
  }
  return ctx.session
}

export function signOut(ctx: AppContext): void {
  if (ctx.session) {
    ctx.repos.admin.addAudit(ctx.session.user.id, 'auth.sign_out', 'clinician', ctx.session.user.id, 'success')
  }
  ctx.session = null
}
