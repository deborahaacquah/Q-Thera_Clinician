import type { Db } from '../database/db'
import { PatientRepository } from './patient-repository'
import { SessionRepository } from './session-repository'
import { ExercisePlanRepository } from './exercise-plan-repository'
import { ContentRepository } from './content-repository'
import { AdminRepository } from './admin-repository'
import { QueryRepository } from './query-repository'

export interface Repositories {
  patients: PatientRepository
  sessions: SessionRepository
  exercises: ExercisePlanRepository
  content: ContentRepository
  admin: AdminRepository
  query: QueryRepository
}

export function createRepositories(db: Db): Repositories {
  return {
    patients: new PatientRepository(db),
    sessions: new SessionRepository(db),
    exercises: new ExercisePlanRepository(db),
    content: new ContentRepository(db),
    admin: new AdminRepository(db),
    query: new QueryRepository(db)
  }
}
