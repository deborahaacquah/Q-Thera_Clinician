import type { Db } from '../database/db'
import type { Repositories } from '../repositories'
import type { AuthSession } from '@shared/domain/auth'

// Holds process-wide singletons: the database, repositories and the current
// authenticated session (kept in the main process, never in the renderer).
export interface AppContext {
  db: Db
  repos: Repositories
  session: AuthSession | null
}

export function createAppContext(db: Db, repos: Repositories): AppContext {
  return { db, repos, session: null }
}
