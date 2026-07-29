import { describe, expect, it } from 'vitest'
import {
  createExerciseSchema,
  credentialsSchema,
  reportOptionsSchema,
  sessionFiltersSchema,
  twoFactorSchema,
  updateHierarchySchema
} from '@shared/validation/schemas'

describe('validation schemas', () => {
  it('accepts valid credentials and rejects a bad email', () => {
    expect(credentialsSchema.safeParse({ email: 'a@b.co', password: 'x', organisationId: 'o' }).success).toBe(true)
    expect(credentialsSchema.safeParse({ email: 'not-an-email', password: 'x', organisationId: 'o' }).success).toBe(
      false
    )
  })

  it('requires a 6-digit two-factor code', () => {
    expect(twoFactorSchema.safeParse({ pendingUserId: 'u', code: '246810' }).success).toBe(true)
    expect(twoFactorSchema.safeParse({ pendingUserId: 'u', code: '123' }).success).toBe(false)
    expect(twoFactorSchema.safeParse({ pendingUserId: 'u', code: 'abcdef' }).success).toBe(false)
  })

  it('applies defaults for session filters (page/pageSize)', () => {
    const parsed = sessionFiltersSchema.parse(undefined)
    expect(parsed.page).toBe(1)
    expect(parsed.pageSize).toBe(12)
  })

  it('requires explicit confirmation to update a hierarchy', () => {
    const base = { planId: 'p', order: [{ exerciseId: 'e', position: 1 }] }
    expect(updateHierarchySchema.safeParse({ ...base, confirmed: true }).success).toBe(true)
    expect(updateHierarchySchema.safeParse({ ...base, confirmed: false }).success).toBe(false)
    expect(updateHierarchySchema.safeParse(base).success).toBe(false)
  })

  it('fills measurement + report include defaults', () => {
    const ex = createExerciseSchema.parse({
      patientId: 'p',
      title: 'Ask a question',
      exposureType: 'in_vivo',
      goal: 'practise',
      measurementConfiguration: {}
    })
    expect(ex.measurementConfiguration.heartRate).toBe(true)
    expect(ex.measurementConfiguration.hrv).toBe(false)
    expect(ex.assignNow).toBe(false)

    const report = reportOptionsSchema.parse({ type: 'individual_session' })
    expect(report.includeSuds).toBe(true)
    expect(report.includeHrv).toBe(false)
  })

  it('rejects an unknown exposure type', () => {
    expect(
      createExerciseSchema.safeParse({
        patientId: 'p',
        title: 'x',
        exposureType: 'telepathic',
        goal: 'g',
        measurementConfiguration: {}
      }).success
    ).toBe(false)
  })
})
