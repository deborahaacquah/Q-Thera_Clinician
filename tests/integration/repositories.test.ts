// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { Db } from '../../src/main/database/db'
import { createRepositories, type Repositories } from '../../src/main/repositories'
import { seedDatabase, isDatabaseSeeded } from '../../src/main/database/seed'

let db: Db
let repos: Repositories
let dbPath: string

beforeAll(async () => {
  dbPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'qthera-')), 'test.sqlite')
  db = new Db(dbPath)
  await db.init()
  seedDatabase(db)
  repos = createRepositories(db)
})

afterAll(() => {
  db.close()
  try {
    fs.rmSync(path.dirname(dbPath), { recursive: true, force: true })
  } catch {
    /* ignore */
  }
})

describe('database + repositories', () => {
  it('seeds the primary cohort', () => {
    expect(isDatabaseSeeded(db)).toBe(true)
    const { items, total } = repos.patients.list({ page: 1, pageSize: 20 })
    expect(total).toBeGreaterThanOrEqual(9)
    expect(items.some((p) => p.displayName === 'Maya K.')).toBe(true)
  })

  it('filters patients by search term', () => {
    const { items } = repos.patients.list({ search: 'Maya', page: 1, pageSize: 20 })
    expect(items).toHaveLength(1)
    expect(items[0].displayName).toBe('Maya K.')
  })

  it('assembles the detailed session bundle with phase bands and events', () => {
    const detail = repos.sessions.getDetail('sess-maya-primary')
    expect(detail).not.toBeNull()
    expect(detail!.session.sudsStart).toBe(6)
    expect(detail!.session.sudsPeak).toBe(8)
    expect(detail!.session.sudsEnd).toBe(4)
    expect(detail!.events.length).toBe(3)
    expect(detail!.physiological.length).toBeGreaterThan(20)
    // A short poor-contact window + missing samples were seeded.
    expect(detail!.physiological.some((p) => p.signalQuality === 'limited')).toBe(true)
    expect(detail!.physiological.some((p) => p.heartRate === null)).toBe(true)
    expect(detail!.phaseBands.length).toBeGreaterThanOrEqual(3)
  })

  it('produces descriptive (non-scoring) patient analytics', () => {
    const analytics = repos.query.patientAnalytics('pat-maya')
    expect(analytics.exercisesAssigned).toBeGreaterThan(0)
    expect(Array.isArray(analytics.descriptivePatterns)).toBe(true)
    // Descriptive language only — no "score", "rank", "success" or "failure".
    const joined = analytics.descriptivePatterns.join(' ').toLowerCase()
    expect(joined).not.toMatch(/\bscore\b|\brank\b|\bsuccess\b|\bfailure\b/)
  })

  it('builds an overview summary without ranking patients', () => {
    const overview = repos.query.overview('clin-elena')
    expect(overview.activePatients).toBeGreaterThan(0)
    expect(overview.sessionsAwaitingReview).toBeGreaterThan(0)
  })

  it('records audit entries and marks a session reviewed', () => {
    repos.sessions.markReviewed({ sessionId: 'sess-maya-primary', reviewStatus: 'reviewed' }, 'clin-elena')
    repos.admin.addAudit('clin-elena', 'session.mark_reviewed', 'session', 'sess-maya-primary', 'success')
    const { items } = repos.admin.listAudit({ page: 1, pageSize: 50 })
    expect(items.some((a) => a.action === 'session.mark_reviewed')).toBe(true)
    const reviewed = repos.sessions.getById('sess-maya-primary')
    expect(reviewed!.reviewStatus).toBe('reviewed')
  })

  it('persists a clinician note and reads it back', () => {
    const note = repos.content.createNote(
      {
        patientId: 'pat-maya',
        sessionId: 'sess-maya-primary',
        exerciseId: null,
        noteType: 'session_review',
        content: 'Discuss over-rehearsal at next appointment.',
        visibility: 'clinical_team_only',
        anchorElapsedSeconds: 120
      },
      'clin-elena'
    )
    const notes = repos.content.listNotesForPatient('pat-maya')
    expect(notes.some((n) => n.id === note.id)).toBe(true)
  })
})
