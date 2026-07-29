import { test, expect, _electron as electron, type ElectronApplication, type Page } from '@playwright/test'
import fs from 'fs'
import os from 'os'
import path from 'path'

let app: ElectronApplication
let page: Page
let dbDir: string

test.beforeAll(async () => {
  // Launch the built app against a fresh, temporary seeded database.
  dbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'qthera-e2e-'))
  app = await electron.launch({
    args: ['.'],
    cwd: path.resolve(__dirname, '../..'),
    env: {
      ...process.env,
      QTHERA_DB_PATH: path.join(dbDir, 'e2e.sqlite'),
      NODE_ENV: 'production'
    }
  })
  page = await app.firstWindow()
  await page.waitForLoadState('domcontentloaded')
})

test.afterAll(async () => {
  await app?.close()
  try {
    fs.rmSync(dbDir, { recursive: true, force: true })
  } catch {
    /* ignore */
  }
})

test('clinician can sign in, review a session, annotate, and sign out', async () => {
  // 1. Sign in (form is pre-filled with the demo credentials).
  await expect(page.getByRole('heading', { name: 'Clinician sign-in' })).toBeVisible()
  await page.getByRole('button', { name: 'Sign in to workspace' }).click()

  // 2. Two-factor verification.
  await expect(page.getByText('Two-factor verification code')).toBeVisible()
  await page.locator('#code').fill('246810')
  await page.getByRole('button', { name: 'Verify & continue' }).click()

  // 3. Overview loads.
  await expect(page.getByRole('heading', { name: 'Overview', exact: true })).toBeVisible({ timeout: 15000 })
  await expect(page.getByText('Active patients')).toBeVisible()

  // 3a. Security posture checks (while authenticated).
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const isolation = await page.evaluate(() => ({
    hasRequire: typeof (window as any).require !== 'undefined',
    hasProcess: typeof (window as any).process !== 'undefined',
    hasBridge: typeof (window as any).qthera !== 'undefined'
  }))
  expect(isolation.hasRequire).toBe(false)
  expect(isolation.hasProcess).toBe(false)
  expect(isolation.hasBridge).toBe(true)

  // Invalid IPC payload is rejected by Zod validation in the main process.
  const invalid = await page.evaluate(() => (window as any).qthera.sessions.getById(''))
  expect(invalid.ok).toBe(false)

  // An unapproved external URL is refused by the validated open handler.
  const external = await page.evaluate(() =>
    (window as any).qthera.system.openExternal({ url: 'https://evil.example.com' })
  )
  expect(external.ok).toBe(true)
  expect(external.data.opened).toBe(false)
  /* eslint-enable @typescript-eslint/no-explicit-any */

  // 4. Open the primary session directly (deterministic id from the seed).
  await page.evaluate(() => {
    window.location.hash = '#/sessions/sess-maya-primary'
  })
  await expect(page.getByRole('heading', { name: /Ask one question/ })).toBeVisible({ timeout: 15000 })

  // 5. Toggle a chart layer (HRV) — a pressed toggle button.
  const hrvToggle = page.getByRole('button', { name: 'HRV', pressed: false })
  await hrvToggle.click()

  // 6. Add a time-stamped clinician note.
  await page.locator('#note').fill('Discuss over-rehearsal at the next appointment.')
  await page.getByRole('button', { name: 'Add note' }).click()
  await expect(page.getByText('Discuss over-rehearsal at the next appointment.')).toBeVisible({ timeout: 10000 })

  // 7. Mark the session reviewed.
  await page.getByRole('button', { name: 'Mark reviewed' }).click()

  // 8. Open the Three-Layer Review.
  await page.getByRole('link', { name: 'Three-Layer Review' }).click()
  await expect(page.getByRole('heading', { name: 'Three-Layer Review', exact: true })).toBeVisible()
  await expect(page.getByText('What the patient expected')).toBeVisible()
  await expect(page.getByText('What the body signal showed')).toBeVisible()

  // 9. Open Messages & Notes.
  await page.evaluate(() => {
    window.location.hash = '#/messages'
  })
  await expect(page.getByRole('heading', { name: 'Messages & Notes' })).toBeVisible()

  // 10. Generate a report preview.
  await page.evaluate(() => {
    window.location.hash = '#/reports'
  })
  await expect(page.getByRole('heading', { name: 'Reports' })).toBeVisible()
  await page.getByRole('button', { name: 'Preview' }).click()
  await expect(page.getByText(/Report details/)).toBeVisible({ timeout: 10000 })

  // 11. Sign out.
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('heading', { name: 'Clinician sign-in' })).toBeVisible({ timeout: 10000 })
})
