import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { Loader2, ShieldCheck } from 'lucide-react'
import { QTheraWordmark } from '../../components/common/logo'
import { api, unwrap } from '../../services/client'
import { useAuthStore } from '../../stores/auth-store'
import { DEMO } from '@shared/constants'
import type { OrganisationOption } from '@shared/domain/auth'

interface SignInForm {
  organisationId: string
  email: string
  password: string
  rememberDevice: boolean
}

export function SignInPage() {
  const navigate = useNavigate()
  const setSession = useAuthStore((s) => s.setSession)
  const [organisations, setOrganisations] = useState<OrganisationOption[]>([])
  const [stage, setStage] = useState<'credentials' | 'two_factor'>('credentials')
  const [pendingUserId, setPendingUserId] = useState<string | null>(null)
  const [twoFactorCode, setTwoFactorCode] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<SignInForm>({
    defaultValues: {
      organisationId: DEMO.organisationId,
      email: DEMO.email,
      password: DEMO.password,
      rememberDevice: false
    }
  })

  useEffect(() => {
    unwrap(api().auth.listOrganisations())
      .then(setOrganisations)
      .catch(() => setOrganisations([]))
  }, [])

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    setSubmitting(true)
    try {
      const result = await unwrap(api().auth.signIn(values))
      if (result.stage === 'awaiting_two_factor' && result.pendingUserId) {
        setPendingUserId(result.pendingUserId)
        setStage('two_factor')
      } else if (result.stage === 'authenticated' && result.session) {
        setSession(result.session)
        navigate('/overview')
      } else {
        setFormError(result.message ?? 'Unable to sign in.')
      }
    } catch (e) {
      setFormError((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  })

  const verifyTwoFactor = async () => {
    if (!pendingUserId) return
    setFormError(null)
    setSubmitting(true)
    try {
      const result = await unwrap(api().auth.verifyTwoFactor({ pendingUserId, code: twoFactorCode }))
      if (result.stage === 'authenticated' && result.session) {
        setSession(result.session)
        navigate('/overview')
      } else {
        setFormError(result.message ?? 'Verification failed.')
      }
    } catch (e) {
      setFormError((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-nav to-indigo-deep p-6">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-card bg-surface-card shadow-raised md:grid-cols-2">
        <div className="hidden flex-col justify-between bg-indigo-deep p-8 text-white md:flex">
          <QTheraWordmark light />
          <div>
            <h2 className="text-2xl font-bold">See the session. Understand the learning.</h2>
            <p className="mt-3 text-sm text-white/70">
              A clinician workspace for reviewing guided exposure practice — patient expectations, what
              they reported and did, and physiological context, side by side.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-white/10 p-3 text-xs text-white/80">
            <ShieldCheck className="h-4 w-4" aria-hidden />
            Access is limited to authorised members of your clinical organisation.
          </div>
        </div>

        <div className="p-8">
          <h1 className="text-xl font-bold text-ink-heading">Clinician sign-in</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            {stage === 'credentials'
              ? 'Enter your professional credentials to access the workspace.'
              : 'Enter the verification code required by your organisation.'}
          </p>

          {formError && (
            <div role="alert" className="mt-4 rounded-lg bg-clinical-terracotta/10 px-3 py-2 text-sm text-clinical-terracotta">
              {formError}
            </div>
          )}

          {stage === 'credentials' ? (
            <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label className="qt-label" htmlFor="organisationId">
                  Clinical organisation
                </label>
                <select id="organisationId" className="qt-input" {...register('organisationId', { required: true })}>
                  {organisations.map((org) => (
                    <option key={org.id} value={org.id} disabled={!org.available}>
                      {org.name}
                      {!org.available ? ' (unavailable)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="qt-label" htmlFor="email">
                  Work email
                </label>
                <input
                  id="email"
                  type="email"
                  className="qt-input"
                  {...register('email', { required: 'Enter your work email.' })}
                  aria-invalid={Boolean(errors.email)}
                />
                {errors.email && <p className="mt-1 text-xs text-clinical-terracotta">{errors.email.message}</p>}
              </div>
              <div>
                <label className="qt-label" htmlFor="password">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  className="qt-input"
                  {...register('password', { required: 'Enter your password.' })}
                  aria-invalid={Boolean(errors.password)}
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-clinical-terracotta">{errors.password.message}</p>
                )}
              </div>
              <label className="flex items-center gap-2 text-sm text-ink-secondary">
                <input type="checkbox" {...register('rememberDevice')} /> Remember this device for 30 days
              </label>
              <button type="submit" className="qt-btn-primary w-full" disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                Sign in to workspace
              </button>
            </form>
          ) : (
            <div className="mt-6 space-y-4">
              <div>
                <label className="qt-label" htmlFor="code">
                  Two-factor verification code
                </label>
                <input
                  id="code"
                  autoFocus
                  inputMode="numeric"
                  maxLength={6}
                  className="qt-input tabular tracking-[0.5em]"
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                />
              </div>
              <button className="qt-btn-primary w-full" onClick={verifyTwoFactor} disabled={submitting || twoFactorCode.length !== 6}>
                {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                Verify & continue
              </button>
              <button className="qt-btn-ghost w-full" onClick={() => setStage('credentials')}>
                Back to sign-in
              </button>
            </div>
          )}

          <div className="mt-6 rounded-lg bg-brand-lavender-light p-3 text-xs text-ink-secondary">
            <p className="font-semibold text-ink-heading">Prototype demo credentials</p>
            <p className="mt-1 tabular">
              {DEMO.email} · {DEMO.password} · 2FA {DEMO.twoFactorCode}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
