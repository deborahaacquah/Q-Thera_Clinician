// Local persistence backed by sql.js (SQLite compiled to WebAssembly).
// Chosen so the prototype runs with zero native compilation on any platform.
// The repository layer above this is storage-agnostic: a better-sqlite3 driver
// exposing the same `all/get/run` surface can be substituted where a native
// toolchain is available.

import { createRequire } from 'module'
import fs from 'fs'
import path from 'path'
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js'
import { MIGRATIONS } from './schema'
import { logger } from '../logging/logger'

const require = createRequire(import.meta.url)

type Params = Record<string, unknown> | unknown[] | undefined

function normaliseParams(params: Params): Record<string, unknown> | unknown[] {
  if (params === undefined) return []
  return params
}

export class Db {
  private sql!: SqlJsStatic
  private database!: Database
  private dbPath: string
  private persistTimer: NodeJS.Timeout | null = null
  private dirty = false

  constructor(dbPath: string) {
    this.dbPath = dbPath
  }

  async init(): Promise<void> {
    const sqlJsDir = path.dirname(require.resolve('sql.js'))
    this.sql = await initSqlJs({
      locateFile: (file: string) => path.join(sqlJsDir, file)
    })

    if (fs.existsSync(this.dbPath)) {
      const buffer = fs.readFileSync(this.dbPath)
      this.database = new this.sql.Database(buffer)
    } else {
      fs.mkdirSync(path.dirname(this.dbPath), { recursive: true })
      this.database = new this.sql.Database()
    }
    this.database.run('PRAGMA foreign_keys = ON;')
    this.runMigrations()
  }

  private runMigrations(): void {
    this.database.run(
      'CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, name TEXT, applied_at TEXT);'
    )
    const appliedRows = this.all<{ version: number }>('SELECT version FROM schema_migrations')
    const applied = new Set(appliedRows.map((r) => r.version))
    for (const migration of MIGRATIONS) {
      if (applied.has(migration.version)) continue
      logger.info('db.migrate', { version: migration.version, name: migration.name })
      this.database.run('BEGIN;')
      try {
        this.database.run(migration.up)
        this.database.run('INSERT INTO schema_migrations (version, name, applied_at) VALUES (?,?,?)', [
          migration.version,
          migration.name,
          new Date().toISOString()
        ])
        this.database.run('COMMIT;')
      } catch (error) {
        this.database.run('ROLLBACK;')
        throw error
      }
    }
    this.persistNow()
  }

  all<T = Record<string, unknown>>(sql: string, params?: Params): T[] {
    const stmt = this.database.prepare(sql)
    try {
      stmt.bind(normaliseParams(params) as never)
      const rows: T[] = []
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as T)
      }
      return rows
    } finally {
      stmt.free()
    }
  }

  get<T = Record<string, unknown>>(sql: string, params?: Params): T | null {
    const rows = this.all<T>(sql, params)
    return rows.length > 0 ? rows[0] : null
  }

  run(sql: string, params?: Params): void {
    this.database.run(sql, normaliseParams(params) as never)
    this.markDirty()
  }

  transaction(fn: () => void): void {
    this.database.run('BEGIN;')
    try {
      fn()
      this.database.run('COMMIT;')
      this.markDirty()
    } catch (error) {
      this.database.run('ROLLBACK;')
      throw error
    }
  }

  count(table: string): number {
    const row = this.get<{ c: number }>(`SELECT COUNT(*) AS c FROM ${table}`)
    return row?.c ?? 0
  }

  private markDirty(): void {
    this.dirty = true
    if (this.persistTimer) return
    // Debounce disk writes so bursts of mutations flush once.
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null
      if (this.dirty) this.persistNow()
    }, 150)
  }

  persistNow(): void {
    try {
      const data = this.database.export()
      const tmp = `${this.dbPath}.tmp`
      fs.writeFileSync(tmp, Buffer.from(data))
      fs.renameSync(tmp, this.dbPath)
      this.dirty = false
    } catch (error) {
      logger.error('db.persist_failed', { message: (error as Error).message })
    }
  }

  close(): void {
    if (this.persistTimer) {
      clearTimeout(this.persistTimer)
      this.persistTimer = null
    }
    this.persistNow()
    this.database.close()
  }

  getPath(): string {
    return this.dbPath
  }
}
