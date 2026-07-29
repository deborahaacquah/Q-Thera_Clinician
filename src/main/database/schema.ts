// Versioned SQL schema + migrations. This is genuine SQLite DDL executed by
// sql.js (SQLite compiled to WebAssembly). Each migration is applied in order
// and recorded in `schema_migrations`.

export interface Migration {
  version: number
  name: string
  up: string
}

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: 'initial_schema',
    up: /* sql */ `
      CREATE TABLE IF NOT EXISTS organisations (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        clinic_name TEXT NOT NULL,
        address TEXT NOT NULL DEFAULT '',
        contact_email TEXT NOT NULL DEFAULT '',
        support_information TEXT NOT NULL DEFAULT '',
        timezone TEXT NOT NULL DEFAULT 'UTC',
        privacy_configuration TEXT NOT NULL DEFAULT '',
        available INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS clinicians (
        id TEXT PRIMARY KEY,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        title TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL DEFAULT '',
        avatar_url TEXT,
        role TEXT NOT NULL,
        organisation_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        two_factor_enabled INTEGER NOT NULL DEFAULT 1,
        temporary_access_until TEXT,
        last_active_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (organisation_id) REFERENCES organisations(id)
      );
      CREATE INDEX IF NOT EXISTS idx_clinicians_org ON clinicians(organisation_id);

      CREATE TABLE IF NOT EXISTS patients (
        id TEXT PRIMARY KEY,
        display_name TEXT NOT NULL,
        initials TEXT NOT NULL,
        pronouns TEXT NOT NULL DEFAULT '',
        patient_reference TEXT NOT NULL,
        assigned_clinician_id TEXT NOT NULL,
        treatment_focus TEXT NOT NULL DEFAULT '',
        current_plan_id TEXT,
        next_appointment_at TEXT,
        connected_at TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        consent_status TEXT NOT NULL DEFAULT 'current',
        wearable_status TEXT NOT NULL DEFAULT 'connected',
        last_activity_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (assigned_clinician_id) REFERENCES clinicians(id)
      );
      CREATE INDEX IF NOT EXISTS idx_patients_clinician ON patients(assigned_clinician_id);
      CREATE INDEX IF NOT EXISTS idx_patients_status ON patients(status);

      CREATE TABLE IF NOT EXISTS clinician_patient_assignments (
        clinician_id TEXT NOT NULL,
        patient_id TEXT NOT NULL,
        PRIMARY KEY (clinician_id, patient_id)
      );

      CREATE TABLE IF NOT EXISTS consents (
        id TEXT PRIMARY KEY,
        patient_id TEXT NOT NULL,
        session_data INTEGER NOT NULL DEFAULT 1,
        wearable_data INTEGER NOT NULL DEFAULT 1,
        messaging INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'current',
        updated_at TEXT NOT NULL,
        FOREIGN KEY (patient_id) REFERENCES patients(id)
      );

      CREATE TABLE IF NOT EXISTS exposure_plans (
        id TEXT PRIMARY KEY,
        patient_id TEXT NOT NULL,
        title TEXT NOT NULL,
        treatment_focus TEXT NOT NULL DEFAULT '',
        agreed_goal TEXT NOT NULL DEFAULT '',
        current_hierarchy_position INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'active',
        review_date TEXT,
        created_by TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (patient_id) REFERENCES patients(id)
      );
      CREATE INDEX IF NOT EXISTS idx_plans_patient ON exposure_plans(patient_id);

      CREATE TABLE IF NOT EXISTS exposure_exercises (
        id TEXT PRIMARY KEY,
        plan_id TEXT,
        patient_id TEXT NOT NULL,
        title TEXT NOT NULL,
        exposure_type TEXT NOT NULL,
        goal TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        patient_instructions TEXT NOT NULL DEFAULT '',
        clinician_instructions TEXT NOT NULL DEFAULT '',
        approved_boundaries TEXT NOT NULL DEFAULT '',
        stopping_guidance TEXT NOT NULL DEFAULT '',
        location_context TEXT NOT NULL DEFAULT '',
        suggested_duration_minutes INTEGER NOT NULL DEFAULT 15,
        repetition_target INTEGER NOT NULL DEFAULT 1,
        due_date TEXT,
        hierarchy_position INTEGER NOT NULL DEFAULT 1,
        estimated_difficulty INTEGER NOT NULL DEFAULT 5,
        wearable_requirement TEXT NOT NULL DEFAULT 'optional',
        measurement_configuration TEXT NOT NULL DEFAULT '{}',
        status TEXT NOT NULL DEFAULT 'draft',
        assigned_by TEXT NOT NULL,
        assigned_at TEXT,
        attempts_completed INTEGER NOT NULL DEFAULT 0,
        last_attempt_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (patient_id) REFERENCES patients(id)
      );
      CREATE INDEX IF NOT EXISTS idx_exercises_patient ON exposure_exercises(patient_id);
      CREATE INDEX IF NOT EXISTS idx_exercises_plan ON exposure_exercises(plan_id);

      CREATE TABLE IF NOT EXISTS exposure_sessions (
        id TEXT PRIMARY KEY,
        patient_id TEXT NOT NULL,
        exercise_id TEXT NOT NULL,
        clinician_id TEXT NOT NULL,
        started_at TEXT NOT NULL,
        ended_at TEXT,
        duration_seconds INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'completed',
        completion_reason TEXT,
        current_phase TEXT NOT NULL DEFAULT 'reflection',
        prediction_text TEXT NOT NULL DEFAULT '',
        likelihood_before INTEGER,
        likelihood_after INTEGER,
        suds_start INTEGER,
        suds_peak INTEGER,
        suds_end INTEGER,
        actual_outcome TEXT NOT NULL DEFAULT '',
        learning_statement TEXT NOT NULL DEFAULT '',
        note_to_clinician TEXT NOT NULL DEFAULT '',
        reflection_status TEXT NOT NULL DEFAULT 'submitted',
        review_status TEXT NOT NULL DEFAULT 'awaiting_review',
        reviewed_by TEXT,
        reviewed_at TEXT,
        wearable_mode TEXT NOT NULL DEFAULT 'optional',
        data_source TEXT NOT NULL DEFAULT 'simulated',
        data_quality TEXT NOT NULL DEFAULT 'good',
        sync_status TEXT NOT NULL DEFAULT 'local_only',
        patient_requested_review INTEGER NOT NULL DEFAULT 0,
        is_simulated INTEGER NOT NULL DEFAULT 1,
        baseline_heart_rate INTEGER,
        peak_heart_rate INTEGER,
        ending_heart_rate INTEGER,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (patient_id) REFERENCES patients(id),
        FOREIGN KEY (exercise_id) REFERENCES exposure_exercises(id)
      );
      CREATE INDEX IF NOT EXISTS idx_sessions_patient ON exposure_sessions(patient_id);
      CREATE INDEX IF NOT EXISTS idx_sessions_exercise ON exposure_sessions(exercise_id);
      CREATE INDEX IF NOT EXISTS idx_sessions_review ON exposure_sessions(review_status);
      CREATE INDEX IF NOT EXISTS idx_sessions_started ON exposure_sessions(started_at);

      CREATE TABLE IF NOT EXISTS session_events (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        event_time TEXT NOT NULL,
        elapsed_seconds INTEGER NOT NULL DEFAULT 0,
        suds_value INTEGER,
        note TEXT NOT NULL DEFAULT '',
        source TEXT NOT NULL DEFAULT 'patient_self_report',
        FOREIGN KEY (session_id) REFERENCES exposure_sessions(id)
      );
      CREATE INDEX IF NOT EXISTS idx_events_session ON session_events(session_id);

      CREATE TABLE IF NOT EXISTS suds_ratings (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        value INTEGER NOT NULL,
        phase TEXT NOT NULL DEFAULT 'exposure',
        recorded_at TEXT NOT NULL,
        elapsed_seconds INTEGER NOT NULL DEFAULT 0,
        source TEXT NOT NULL DEFAULT 'patient_self_report',
        FOREIGN KEY (session_id) REFERENCES exposure_sessions(id)
      );
      CREATE INDEX IF NOT EXISTS idx_suds_session ON suds_ratings(session_id);

      CREATE TABLE IF NOT EXISTS physiological_samples (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        recorded_at TEXT NOT NULL,
        elapsed_seconds INTEGER NOT NULL DEFAULT 0,
        heart_rate INTEGER,
        hrv_metric_name TEXT,
        hrv_value REAL,
        signal_quality TEXT NOT NULL DEFAULT 'good',
        recording_condition TEXT NOT NULL DEFAULT '',
        data_source TEXT NOT NULL DEFAULT 'simulated',
        is_simulated INTEGER NOT NULL DEFAULT 1,
        FOREIGN KEY (session_id) REFERENCES exposure_sessions(id)
      );
      CREATE INDEX IF NOT EXISTS idx_phys_session ON physiological_samples(session_id);

      CREATE TABLE IF NOT EXISTS reflections (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL UNIQUE,
        actual_outcome TEXT NOT NULL DEFAULT '',
        feared_outcome_occurred INTEGER,
        likelihood_after INTEGER,
        post_session_suds INTEGER,
        learning TEXT NOT NULL DEFAULT '',
        safety_behaviours TEXT NOT NULL DEFAULT '',
        note_to_clinician TEXT NOT NULL DEFAULT '',
        submitted_at TEXT,
        status TEXT NOT NULL DEFAULT 'submitted',
        FOREIGN KEY (session_id) REFERENCES exposure_sessions(id)
      );

      CREATE TABLE IF NOT EXISTS safety_behaviours (
        id TEXT PRIMARY KEY,
        session_id TEXT NOT NULL,
        description TEXT NOT NULL,
        frequency TEXT NOT NULL DEFAULT '',
        source TEXT NOT NULL DEFAULT 'patient_self_report',
        FOREIGN KEY (session_id) REFERENCES exposure_sessions(id)
      );

      CREATE TABLE IF NOT EXISTS clinician_notes (
        id TEXT PRIMARY KEY,
        patient_id TEXT NOT NULL,
        session_id TEXT,
        exercise_id TEXT,
        author_id TEXT NOT NULL,
        note_type TEXT NOT NULL DEFAULT 'session_review',
        content TEXT NOT NULL,
        visibility TEXT NOT NULL DEFAULT 'clinical_team_only',
        anchor_elapsed_seconds INTEGER,
        version INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (patient_id) REFERENCES patients(id)
      );
      CREATE INDEX IF NOT EXISTS idx_notes_patient ON clinician_notes(patient_id);
      CREATE INDEX IF NOT EXISTS idx_notes_session ON clinician_notes(session_id);

      CREATE TABLE IF NOT EXISTS conversations (
        id TEXT PRIMARY KEY,
        patient_id TEXT NOT NULL UNIQUE,
        created_at TEXT NOT NULL,
        FOREIGN KEY (patient_id) REFERENCES patients(id)
      );

      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        conversation_id TEXT NOT NULL,
        sender_id TEXT NOT NULL,
        receiver_id TEXT NOT NULL,
        is_from_clinician INTEGER NOT NULL DEFAULT 1,
        body TEXT NOT NULL,
        created_at TEXT NOT NULL,
        read_at TEXT,
        linked_session_id TEXT,
        linked_exercise_id TEXT,
        status TEXT NOT NULL DEFAULT 'sent',
        FOREIGN KEY (conversation_id) REFERENCES conversations(id)
      );
      CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);

      CREATE TABLE IF NOT EXISTS resources (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        type TEXT NOT NULL,
        audience TEXT NOT NULL DEFAULT 'patient',
        language TEXT NOT NULL DEFAULT 'English',
        estimated_duration TEXT NOT NULL DEFAULT '',
        author TEXT NOT NULL DEFAULT '',
        review_status TEXT NOT NULL DEFAULT 'draft',
        file_reference TEXT,
        format TEXT NOT NULL DEFAULT 'PDF',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS resource_assignments (
        id TEXT PRIMARY KEY,
        resource_id TEXT NOT NULL,
        patient_id TEXT NOT NULL,
        assigned_at TEXT NOT NULL,
        FOREIGN KEY (resource_id) REFERENCES resources(id),
        FOREIGN KEY (patient_id) REFERENCES patients(id)
      );

      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        message TEXT NOT NULL DEFAULT '',
        related_entity_type TEXT,
        related_entity_id TEXT,
        created_at TEXT NOT NULL,
        read_at TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);

      CREATE TABLE IF NOT EXISTS reports (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        patient_id TEXT,
        generated_by TEXT NOT NULL,
        generated_at TEXT NOT NULL,
        range_start TEXT,
        range_end TEXT,
        contains_simulated INTEGER NOT NULL DEFAULT 0,
        file_reference TEXT
      );

      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        actor_id TEXT NOT NULL,
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT,
        timestamp TEXT NOT NULL,
        metadata TEXT NOT NULL DEFAULT '',
        result TEXT NOT NULL DEFAULT 'success'
      );
      CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_logs(actor_id);
      CREATE INDEX IF NOT EXISTS idx_audit_ts ON audit_logs(timestamp);

      CREATE TABLE IF NOT EXISTS application_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        data TEXT NOT NULL
      );
    `
  }
]
