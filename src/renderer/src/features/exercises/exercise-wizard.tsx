import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { PageHeader } from '../../components/common/primitives'
import { EmptyState } from '../../components/feedback/states'
import { ConfirmationDialog } from '../../components/common/modal'
import { useToast } from '../../components/common/toast'
import { useCreateExercise } from '../../hooks/queries'
import { useAuthStore } from '../../stores/auth-store'
import { EXPOSURE_TYPES, WEARABLE_REQUIREMENTS, labelFor } from '@shared/domain/enums'
import type { CreateExerciseInput } from '@shared/validation/schemas'
import type { MeasurementConfiguration } from '@shared/domain/models'

const MEASUREMENT_KEYS: Array<{ key: keyof MeasurementConfiguration; label: string }> = [
  { key: 'fearedPrediction', label: 'Feared prediction' },
  { key: 'likelihoodBefore', label: 'Predicted likelihood before' },
  { key: 'preSessionSuds', label: 'Pre-session SUDS' },
  { key: 'midSessionSuds', label: 'Mid-session SUDS prompts' },
  { key: 'eventMarkers', label: 'Event markers' },
  { key: 'heartRate', label: 'Heart rate' },
  { key: 'hrv', label: 'HRV' },
  { key: 'signalQuality', label: 'Signal quality' },
  { key: 'postSessionSuds', label: 'Post-session SUDS' },
  { key: 'likelihoodAfter', label: 'Predicted likelihood after' },
  { key: 'actualOutcome', label: 'Actual outcome' },
  { key: 'learningReflection', label: 'Learning reflection' },
  { key: 'safetyBehaviours', label: 'Safety behaviours' },
  { key: 'noteToClinician', label: 'Note to clinician' }
]

const DEFAULT_MEASUREMENT: MeasurementConfiguration = {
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

const STEPS = ['Details', 'Clinical instructions', 'Information to capture', 'Wearable use', 'Review']

export function ExerciseWizardPage() {
  const { patientId } = useParams<{ patientId: string }>()
  const navigate = useNavigate()
  const can = useAuthStore((s) => s.can)
  const { notify } = useToast()
  const createExercise = useCreateExercise()
  const [step, setStep] = useState(0)
  const [cancelOpen, setCancelOpen] = useState(false)

  const { register, handleSubmit, control, watch, formState } = useForm<CreateExerciseInput>({
    defaultValues: {
      patientId,
      planId: null,
      title: '',
      exposureType: 'in_vivo',
      goal: '',
      description: '',
      patientInstructions: '',
      clinicianInstructions: '',
      approvedBoundaries: '',
      stoppingGuidance: '',
      locationContext: '',
      suggestedDurationMinutes: 15,
      repetitionTarget: 3,
      dueDate: null,
      hierarchyPosition: 1,
      estimatedDifficulty: 5,
      wearableRequirement: 'optional',
      measurementConfiguration: DEFAULT_MEASUREMENT,
      assignNow: false
    }
  })

  if (!can('assign_exercises')) {
    return <EmptyState title="Permission required" description="You do not have permission to assign exercises." />
  }

  const submit = (assignNow: boolean) =>
    handleSubmit(async (values) => {
      try {
        await createExercise.mutateAsync({ ...values, patientId: patientId as string, assignNow })
        notify('success', assignNow ? 'Exercise assigned' : 'Draft saved')
        navigate(`/patients/${patientId}/exposure-plan`)
      } catch (e) {
        notify('error', 'Could not save exercise', (e as Error).message)
      }
    })()

  const values = watch()

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Assign exposure exercise" subtitle="Create a clinician-approved exposure exercise." />

      <ol className="mb-6 flex flex-wrap gap-2" aria-label="Wizard steps">
        {STEPS.map((label, i) => (
          <li key={label}>
            <span
              className={`qt-pill ${
                i === step ? 'bg-brand-primary text-white' : i < step ? 'bg-brand-lavender text-brand-primary' : 'bg-line/50 text-ink-muted'
              }`}
            >
              {i + 1}. {label}
            </span>
          </li>
        ))}
      </ol>

      <div className="qt-card p-6">
        {step === 0 && (
          <div className="space-y-4">
            <Field label="Exercise title">
              <input className="qt-input" {...register('title', { required: true })} />
            </Field>
            <Field label="Exposure type">
              <select className="qt-input" {...register('exposureType')}>
                {EXPOSURE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {labelFor(t)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Goal">
              <input className="qt-input" {...register('goal', { required: true })} />
            </Field>
            <Field label="Description">
              <textarea className="qt-input min-h-20" {...register('description')} />
            </Field>
            <Field label="Context / location">
              <input className="qt-input" {...register('locationContext')} />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Suggested duration (min)">
                <input type="number" className="qt-input" {...register('suggestedDurationMinutes', { valueAsNumber: true })} />
              </Field>
              <Field label="Repetition target">
                <input type="number" className="qt-input" {...register('repetitionTarget', { valueAsNumber: true })} />
              </Field>
              <Field label="Hierarchy position">
                <input type="number" className="qt-input" {...register('hierarchyPosition', { valueAsNumber: true })} />
              </Field>
              <Field label="Estimated difficulty (0–10)">
                <input type="number" min={0} max={10} className="qt-input" {...register('estimatedDifficulty', { valueAsNumber: true })} />
              </Field>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <Field label="What the patient should approach (patient instructions)">
              <textarea className="qt-input min-h-20" {...register('patientInstructions')} />
            </Field>
            <Field label="Clinician instructions">
              <textarea className="qt-input min-h-20" {...register('clinicianInstructions')} />
            </Field>
            <Field label="Agreed boundaries">
              <textarea className="qt-input min-h-16" {...register('approvedBoundaries')} />
            </Field>
            <Field label="Stopping guidance">
              <textarea className="qt-input min-h-16" {...register('stoppingGuidance')} />
            </Field>
          </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-2 gap-2">
            {MEASUREMENT_KEYS.map(({ key, label }) => (
              <Controller
                key={key}
                control={control}
                name={`measurementConfiguration.${key}` as const}
                render={({ field }) => (
                  <label className="flex items-center gap-2 rounded-lg border border-line p-2 text-sm">
                    <input
                      type="checkbox"
                      checked={Boolean(field.value)}
                      onChange={(e) => field.onChange(e.target.checked)}
                    />
                    {label}
                  </label>
                )}
              />
            ))}
          </div>
        )}

        {step === 3 && (
          <fieldset className="space-y-2">
            <legend className="qt-label">Wearable use</legend>
            {WEARABLE_REQUIREMENTS.map((w) => (
              <label key={w} className="flex items-center gap-2 rounded-lg border border-line p-2 text-sm">
                <input type="radio" value={w} {...register('wearableRequirement')} />
                {labelFor(w)}
              </label>
            ))}
          </fieldset>
        )}

        {step === 4 && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-ink-heading">Patient-facing preview</h3>
            <div className="rounded-lg bg-brand-lavender-light p-4 text-sm">
              <p className="font-semibold text-ink-heading">{values.title || 'Untitled exercise'}</p>
              <p className="mt-1 text-ink-secondary">{values.goal}</p>
              <p className="mt-2 text-ink">{values.patientInstructions}</p>
              <p className="mt-2 text-xs text-ink-muted">
                {labelFor(values.exposureType)} · {values.suggestedDurationMinutes} min · target{' '}
                {values.repetitionTarget} · wearable {labelFor(values.wearableRequirement)}
              </p>
            </div>
            <p className="text-xs text-ink-secondary">
              The clinician remains responsible for determining whether this exercise is appropriate.
            </p>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            className="qt-btn-ghost"
            onClick={() => (formState.isDirty ? setCancelOpen(true) : navigate(-1))}
          >
            Cancel
          </button>
          <div className="flex gap-2">
            {step > 0 && (
              <button type="button" className="qt-btn-secondary" onClick={() => setStep((s) => s - 1)}>
                <ChevronLeft className="h-4 w-4" aria-hidden /> Back
              </button>
            )}
            {step < STEPS.length - 1 ? (
              <button type="button" className="qt-btn-primary" onClick={() => setStep((s) => s + 1)}>
                Next <ChevronRight className="h-4 w-4" aria-hidden />
              </button>
            ) : (
              <>
                <button type="button" className="qt-btn-secondary" onClick={() => submit(false)} disabled={createExercise.isPending}>
                  Save draft
                </button>
                <button type="button" className="qt-btn-primary" onClick={() => submit(true)} disabled={createExercise.isPending}>
                  Assign now
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <ConfirmationDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Discard unsaved changes?"
        message="You have unsaved changes. Leave without saving this exercise?"
        confirmLabel="Discard"
        destructive
        onConfirm={() => navigate(`/patients/${patientId}/exposure-plan`)}
      />
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="qt-label">{label}</label>
      {children}
    </div>
  )
}
