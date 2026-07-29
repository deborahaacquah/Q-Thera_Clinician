import { useEffect, type ReactNode } from 'react'
import { FlaskConical, Accessibility, ShieldCheck } from 'lucide-react'
import { useSettingsStore } from '../../stores/settings-store'
import { useAuthStore } from '../../stores/auth-store'
import { LoadingSkeleton } from '../../components/feedback/states'
import { PageHeader } from '../../components/common/primitives'
import { DATA_SOURCES, labelFor } from '@shared/domain/enums'
import type { ApplicationSettings } from '@shared/domain/models'

const PRIVACY_NOTE =
  'Designed with privacy-conscious access and data-handling patterns suitable for further organisational and regulatory review. This prototype does not claim HIPAA, GDPR or medical-device compliance.'

export function SettingsPage() {
  const settings = useSettingsStore((state) => state.settings)
  const load = useSettingsStore((state) => state.load)
  const canChange = useAuthStore((state) => state.can('change_settings'))

  useEffect(() => {
    if (settings === null) {
      void load()
    }
  }, [settings, load])

  const apply = (patch: Partial<ApplicationSettings>): void => {
    void useSettingsStore.getState().update(patch)
  }

  return (
    <div>
      <PageHeader
        title="Settings & Privacy"
        subtitle="Configure prototype behaviour, accessibility and data-handling preferences."
      />

      {!canChange && (
        <div className="mb-6 rounded-card border border-clinical-amber/40 bg-clinical-amber/5 p-4 text-sm text-ink-secondary">
          You do not have permission to change settings. Controls below are shown in read-only mode.
        </div>
      )}

      {settings === null ? (
        <LoadingSkeleton rows={6} />
      ) : (
        <div className="space-y-6">
          <Section
            icon={<FlaskConical className="h-5 w-5 text-brand-primary" aria-hidden />}
            title="Prototype mode"
            description="When prototype mode is on, simulated data is labelled everywhere it appears and a “Prototype environment” badge is shown across the app."
          >
            <ToggleRow
              label="Prototype mode"
              description="Enables the prototype environment badge and labelling of non-clinical data."
              checked={settings.prototypeMode}
              disabled={!canChange}
              onChange={(value) => apply({ prototypeMode: value })}
            />
            <ToggleRow
              label="Use simulated physiological data"
              description="Generates simulated heart-rate and HRV data, always labelled as simulated, in place of real device data."
              checked={settings.useSimulatedPhysiologicalData}
              disabled={!canChange}
              onChange={(value) => apply({ useSimulatedPhysiologicalData: value })}
            />
          </Section>

          <Section
            icon={<Accessibility className="h-5 w-5 text-brand-primary" aria-hidden />}
            title="Accessibility"
            description="Adjust the interface to your comfort. Changes apply immediately."
          >
            <Field label="Interface density" htmlFor="interfaceDensity">
              <select
                id="interfaceDensity"
                className="qt-input max-w-xs"
                value={settings.interfaceDensity}
                disabled={!canChange}
                onChange={(event) =>
                  apply({ interfaceDensity: event.target.value as ApplicationSettings['interfaceDensity'] })
                }
              >
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact</option>
              </select>
            </Field>

            <Field label={`Text scale (${settings.textScale.toFixed(2)}×)`} htmlFor="textScale">
              <input
                id="textScale"
                type="range"
                min={0.85}
                max={1.4}
                step={0.05}
                value={settings.textScale}
                disabled={!canChange}
                onChange={(event) => apply({ textScale: Number(event.target.value) })}
                className="w-full max-w-xs"
              />
            </Field>

            <CheckboxRow
              label="Reduced motion"
              description="Minimises animations and transitions."
              checked={settings.reducedMotion}
              disabled={!canChange}
              onChange={(value) => apply({ reducedMotion: value })}
            />
            <CheckboxRow
              label="High contrast"
              description="Increases contrast between text and background."
              checked={settings.highContrast}
              disabled={!canChange}
              onChange={(value) => apply({ highContrast: value })}
            />
            <CheckboxRow
              label="Chart pattern enhancement"
              description="Adds patterns to charts so series are distinguishable without relying on colour."
              checked={settings.chartPatternEnhancement}
              disabled={!canChange}
              onChange={(value) => apply({ chartPatternEnhancement: value })}
            />
          </Section>

          <Section
            icon={<ShieldCheck className="h-5 w-5 text-brand-primary" aria-hidden />}
            title="Data & privacy"
            description="Data-retention preferences and data-source labelling."
          >
            <Field label="Data retention (days)" htmlFor="dataRetentionDays">
              <input
                id="dataRetentionDays"
                type="number"
                min={30}
                max={3650}
                className="qt-input max-w-xs"
                value={settings.dataRetentionDays}
                disabled={!canChange}
                onChange={(event) => apply({ dataRetentionDays: Number(event.target.value) })}
              />
            </Field>

            <div>
              <p className="text-sm font-medium text-ink-heading">Data-source labels</p>
              <p className="mb-2 text-xs text-ink-muted">
                Every measurement is labelled with its source so clinical and non-clinical data are never confused.
              </p>
              <ul className="flex flex-wrap gap-2">
                {DATA_SOURCES.map((source) => (
                  <li key={source} className="qt-pill bg-line/50 text-ink-secondary">
                    {labelFor(source)}
                  </li>
                ))}
              </ul>
            </div>

            <p className="rounded-lg bg-brand-lavender-light p-3 text-xs text-ink-secondary">{PRIVACY_NOTE}</p>
          </Section>
        </div>
      )}
    </div>
  )
}

function Section({
  icon,
  title,
  description,
  children
}: {
  icon: ReactNode
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="qt-card p-5">
      <div className="mb-1 flex items-center gap-2">
        {icon}
        <h2 className="text-base font-semibold text-ink-heading">{title}</h2>
      </div>
      <p className="mb-4 text-xs text-ink-muted">{description}</p>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-ink-heading">
        {label}
      </label>
      {children}
    </div>
  )
}

function ToggleRow({
  label,
  description,
  checked,
  disabled,
  onChange
}: {
  label: string
  description: string
  checked: boolean
  disabled: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <label className="flex items-start justify-between gap-4">
      <span>
        <span className="block text-sm font-medium text-ink-heading">{label}</span>
        <span className="block text-xs text-ink-muted">{description}</span>
      </span>
      <input
        type="checkbox"
        className="mt-1 h-5 w-5 shrink-0 accent-brand-primary"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  )
}

function CheckboxRow({
  label,
  description,
  checked,
  disabled,
  onChange
}: {
  label: string
  description: string
  checked: boolean
  disabled: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <label className="flex items-start gap-3">
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 accent-brand-primary"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>
        <span className="block text-sm font-medium text-ink-heading">{label}</span>
        <span className="block text-xs text-ink-muted">{description}</span>
      </span>
    </label>
  )
}
