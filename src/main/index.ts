import { app, BrowserWindow, session as electronSession } from 'electron'
import path from 'path'
import { fileURLToPath } from 'url'
import { Db } from './database/db'
import { createRepositories } from './repositories'
import { createAppContext } from './services/app-context'
import { registerIpcHandlers } from './ipc/register'
import { isDatabaseSeeded, seedDatabase } from './database/seed'
import { applyCsp, hardenWindow } from './security/window-security'
import { WindowStateStore } from './config/window-state'
import { buildAppMenu } from './windows/menu'
import { APP_ID, DB_FILE_NAME } from '@shared/constants'
import { logger } from './logging/logger'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const isDev = !app.isPackaged
const DEV_SERVER_URL = process.env['ELECTRON_RENDERER_URL']

app.setAppUserModelId(APP_ID)

function resolveDbPath(): string {
  const override = process.env['QTHERA_DB_PATH']
  if (override && override.trim().length > 0) return override
  return path.join(app.getPath('userData'), DB_FILE_NAME)
}

async function initDatabase(): Promise<Db> {
  const db = new Db(resolveDbPath())
  await db.init()
  if (!isDatabaseSeeded(db)) {
    logger.info('db.seed_start')
    seedDatabase(db)
    logger.info('db.seed_done')
  }
  return db
}

// Headless database task mode: `electron . --db-task=migrate|seed|reset`.
function parseDbTask(): string | null {
  const arg = process.argv.find((a) => a.startsWith('--db-task='))
  return arg ? arg.split('=')[1] : null
}

async function runDbTask(task: string): Promise<void> {
  const dbPath = resolveDbPath()
  if (task === 'reset') {
    const fs = await import('fs')
    if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath)
    logger.info('db.reset', { dbPath })
  }
  const db = new Db(dbPath)
  await db.init() // runs migrations
  if (task === 'seed' || task === 'reset') {
    if (!isDatabaseSeeded(db)) seedDatabase(db)
    logger.info('db.task_seed_complete')
  }
  db.close()
  logger.info('db.task_complete', { task })
}

async function createMainWindow(db: Db): Promise<BrowserWindow> {
  const repos = createRepositories(db)
  const ctx = createAppContext(db, repos)
  registerIpcHandlers(ctx, app.getPath('userData'))

  applyCsp(electronSession.defaultSession, isDev)

  const stateStore = new WindowStateStore(app.getPath('userData'))
  const state = stateStore.load()

  const win = new BrowserWindow({
    width: state.width,
    height: state.height,
    x: state.x,
    y: state.y,
    minWidth: 1180,
    minHeight: 720,
    show: false,
    backgroundColor: '#F8F7F4',
    title: 'Q-Thera Clinician',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: true
    }
  })

  if (state.maximized) win.maximize()
  hardenWindow(win, DEV_SERVER_URL)
  buildAppMenu(win)

  win.once('ready-to-show', () => win.show())
  const persist = () => stateStore.save(win)
  win.on('resize', persist)
  win.on('move', persist)
  win.on('close', persist)

  if (isDev && DEV_SERVER_URL) {
    await win.loadURL(DEV_SERVER_URL)
  } else {
    await win.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  return win
}

app.whenReady().then(async () => {
  const dbTask = parseDbTask()
  if (dbTask) {
    try {
      await runDbTask(dbTask)
      app.exit(0)
    } catch (error) {
      logger.error('db.task_failed', { task: dbTask, message: (error as Error).message })
      app.exit(1)
    }
    return
  }

  const db = await initDatabase()
  await createMainWindow(db)

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createMainWindow(db)
    }
  })

  app.on('before-quit', () => {
    try {
      db.close()
    } catch {
      // ignore
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// Extra hardening: refuse creation of any additional web contents we didn't
// explicitly configure.
app.on('web-contents-created', (_e, contents) => {
  contents.setWindowOpenHandler(() => ({ action: 'deny' }))
})
