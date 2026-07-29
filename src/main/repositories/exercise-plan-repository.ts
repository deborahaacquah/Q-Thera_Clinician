import type { Db } from '../database/db'
import type { ExposureExercise, ExposurePlan } from '@shared/domain/models'
import type { CreateExerciseInput, UpdateHierarchyInput } from '@shared/validation/schemas'
import { mapExercise, mapPlan } from './mappers'
import { newId, nowIso } from '../database/ids'

export class ExercisePlanRepository {
  constructor(private db: Db) {}

  getPlanForPatient(patientId: string): ExposurePlan | null {
    const row = this.db.get(
      "SELECT * FROM exposure_plans WHERE patient_id = :pid AND status != 'archived' ORDER BY created_at DESC LIMIT 1",
      { ':pid': patientId }
    )
    return row ? mapPlan(row) : null
  }

  listExercisesForPatient(patientId: string): ExposureExercise[] {
    return this.db
      .all(
        "SELECT * FROM exposure_exercises WHERE patient_id = :pid AND deleted_at IS NULL ORDER BY hierarchy_position ASC",
        { ':pid': patientId }
      )
      .map(mapExercise)
  }

  getExerciseById(id: string): ExposureExercise | null {
    const row = this.db.get('SELECT * FROM exposure_exercises WHERE id = :id AND deleted_at IS NULL', {
      ':id': id
    })
    return row ? mapExercise(row) : null
  }

  createExercise(input: CreateExerciseInput, authorId: string): ExposureExercise {
    const id = newId('ex')
    const now = nowIso()
    const status = input.assignNow ? 'active' : 'draft'
    this.db.run(
      `INSERT INTO exposure_exercises
        (id, plan_id, patient_id, title, exposure_type, goal, description, patient_instructions,
         clinician_instructions, approved_boundaries, stopping_guidance, location_context,
         suggested_duration_minutes, repetition_target, due_date, hierarchy_position,
         estimated_difficulty, wearable_requirement, measurement_configuration, status,
         assigned_by, assigned_at, attempts_completed, created_at, updated_at)
       VALUES (:id,:plan,:pid,:title,:etype,:goal,:desc,:pinstr,:cinstr,:bounds,:stop,:loc,
         :dur,:rep,:due,:pos,:diff,:wear,:meas,:status,:by,:assignedAt,0,:now,:now)`,
      {
        ':id': id,
        ':plan': input.planId,
        ':pid': input.patientId,
        ':title': input.title,
        ':etype': input.exposureType,
        ':goal': input.goal,
        ':desc': input.description,
        ':pinstr': input.patientInstructions,
        ':cinstr': input.clinicianInstructions,
        ':bounds': input.approvedBoundaries,
        ':stop': input.stoppingGuidance,
        ':loc': input.locationContext,
        ':dur': input.suggestedDurationMinutes,
        ':rep': input.repetitionTarget,
        ':due': input.dueDate,
        ':pos': input.hierarchyPosition,
        ':diff': input.estimatedDifficulty,
        ':wear': input.wearableRequirement,
        ':meas': JSON.stringify(input.measurementConfiguration),
        ':status': status,
        ':by': authorId,
        ':assignedAt': input.assignNow ? now : null,
        ':now': now
      }
    )
    return this.getExerciseById(id)!
  }

  assignExercise(exerciseId: string): ExposureExercise | null {
    if (!this.getExerciseById(exerciseId)) return null
    this.db.run(
      "UPDATE exposure_exercises SET status = 'active', assigned_at = :now, updated_at = :now WHERE id = :id",
      { ':now': nowIso(), ':id': exerciseId }
    )
    return this.getExerciseById(exerciseId)
  }

  pauseExercise(exerciseId: string): ExposureExercise | null {
    if (!this.getExerciseById(exerciseId)) return null
    this.db.run(
      "UPDATE exposure_exercises SET status = 'paused', updated_at = :now WHERE id = :id",
      { ':now': nowIso(), ':id': exerciseId }
    )
    return this.getExerciseById(exerciseId)
  }

  updateHierarchy(input: UpdateHierarchyInput): ExposureExercise[] {
    this.db.transaction(() => {
      for (const item of input.order) {
        this.db.run(
          'UPDATE exposure_exercises SET hierarchy_position = :pos, updated_at = :now WHERE id = :id AND plan_id = :plan',
          { ':pos': item.position, ':now': nowIso(), ':id': item.exerciseId, ':plan': input.planId }
        )
      }
    })
    const plan = this.db.get<{ patient_id: string }>('SELECT patient_id FROM exposure_plans WHERE id = :id', {
      ':id': input.planId
    })
    return plan ? this.listExercisesForPatient(plan.patient_id) : []
  }

  countExercisesDueThisWeek(): number {
    const now = new Date()
    const weekAhead = new Date(now.getTime() + 7 * 86400000).toISOString()
    const row = this.db.get<{ c: number }>(
      "SELECT COUNT(*) AS c FROM exposure_exercises WHERE due_date IS NOT NULL AND due_date <= :ahead AND status IN ('active','repeat','approved')",
      { ':ahead': weekAhead }
    )
    return row?.c ?? 0
  }
}
