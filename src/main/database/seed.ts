// Deterministic-ish seed data. Builds the Q-Thera Therapy Centre, Dr. Elena
// Mensah, the primary patient Maya K. with a fully detailed exposure session,
// and a cohort of additional patients with varied states. All physiological
// values are Prototype / Simulated Data and flagged as such.

import type { Db } from './db'
import { hashPassword } from '../security/password'
import { newId } from './ids'
import { DEMO } from '@shared/constants'
import { initialsFromName } from '@shared/utilities/format'

const iso = (d: Date) => d.toISOString()
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000)
const daysAhead = (n: number) => new Date(Date.now() + n * 86400000)
const at = (base: Date, addSeconds: number) => new Date(base.getTime() + addSeconds * 1000)

interface SeedContext {
  db: Db
  now: Date
}

export function isDatabaseSeeded(db: Db): boolean {
  return db.count('patients') > 0
}

export function seedDatabase(db: Db): void {
  const ctx: SeedContext = { db, now: new Date() }
  db.transaction(() => {
    seedOrganisation(ctx)
    const clinicians = seedClinicians(ctx)
    seedSettings(ctx)
    seedResources(ctx)
    seedMaya(ctx, clinicians)
    seedCohort(ctx, clinicians)
  })
  db.persistNow()
}

function seedOrganisation({ db }: SeedContext): void {
  db.run(
    `INSERT INTO organisations (id,name,clinic_name,address,contact_email,support_information,timezone,privacy_configuration,available)
     VALUES (:id,:name,:clinic,:addr,:email,:support,:tz,:privacy,1)`,
    {
      ':id': DEMO.organisationId,
      ':name': DEMO.organisationName,
      ':clinic': 'Q-Thera Therapy Centre',
      ':addr': '14 Cantonments Road, Accra',
      ':email': 'centre@qthera.demo',
      ':support': 'Support: support@qthera.demo · Prototype environment',
      ':tz': 'Africa/Accra',
      ':privacy':
        'Designed with privacy-conscious access and data-handling patterns suitable for further organisational and regulatory review.'
    }
  )
  db.run(
    `INSERT INTO organisations (id,name,clinic_name,address,contact_email,support_information,timezone,privacy_configuration,available)
     VALUES (:id,:name,:clinic,'','','','UTC','',0)`,
    { ':id': 'org-unavailable', ':name': 'Northside Wellbeing (unavailable)', ':clinic': 'Northside' }
  )
}

interface SeededClinicians {
  elena: string
  team: string[]
}

function seedClinicians({ db }: SeedContext): SeededClinicians {
  const elenaId = 'clin-elena'
  const passwordHash = hashPassword(DEMO.password)
  const clinicians: Array<[string, string, string, string, string, string, string]> = [
    // id, first, last, title, email, role, status
    [elenaId, 'Elena', 'Mensah', 'Dr.', DEMO.email, 'lead_clinician', 'active'],
    ['clin-kofi', 'Kofi', 'Asante', 'Dr.', 'kofi@qthera.demo', 'therapist', 'active'],
    ['clin-ama', 'Ama', 'Boateng', 'Ms.', 'ama@qthera.demo', 'clinical_reviewer', 'active'],
    ['clin-yaw', 'Yaw', 'Owusu', 'Dr.', 'yaw@qthera.demo', 'supervisor', 'active'],
    ['clin-nana', 'Nana', 'Adjei', 'Prof.', 'nana@qthera.demo', 'research_reviewer', 'active'],
    ['clin-esi', 'Esi', 'Darko', 'Mr.', 'esi@qthera.demo', 'read_only', 'active'],
    ['clin-kwabena', 'Kwabena', 'Mensah', 'Mr.', 'kwabena@qthera.demo', 'administrator', 'invited']
  ]
  for (const [id, first, last, title, email, role, status] of clinicians) {
    db.run(
      `INSERT INTO clinicians (id,first_name,last_name,title,email,password_hash,avatar_url,role,organisation_id,status,two_factor_enabled,last_active_at,created_at,updated_at)
       VALUES (:id,:first,:last,:title,:email,:hash,NULL,:role,:org,:status,1,:active,:created,:created)`,
      {
        ':id': id,
        ':first': first,
        ':last': last,
        ':title': title,
        ':email': email,
        ':hash': id === elenaId ? passwordHash : hashPassword('Prototype123!'),
        ':role': role,
        ':org': DEMO.organisationId,
        ':status': status,
        ':active': iso(daysAgo(id === elenaId ? 0 : 2)),
        ':created': iso(daysAgo(200))
      }
    )
  }
  return { elena: elenaId, team: clinicians.map((c) => c[0]).filter((id) => id !== elenaId) }
}

function seedSettings({ db }: SeedContext): void {
  db.run('INSERT INTO application_settings (id, data) VALUES (1, :data)', {
    ':data': JSON.stringify({
      prototypeMode: true,
      useSimulatedPhysiologicalData: true,
      interfaceDensity: 'comfortable',
      textScale: 1,
      reducedMotion: false,
      highContrast: false,
      chartPatternEnhancement: false,
      dataRetentionDays: 365,
      notificationPreferences: {
        review_required: true,
        patient_message: true,
        session: true,
        exercise: true,
        appointment: true,
        wearable: true,
        data_sync: true,
        consent: true,
        organisation: true
      }
    })
  })
}

function seedResources({ db }: SeedContext): void {
  const resources: Array<[string, string, string, string, string]> = [
    ['Exposure Therapy Overview', 'patient_education', 'patient', 'PDF', 'How graded exposure works and why it helps.'],
    ['Anxiety & The Brain', 'patient_education', 'patient', 'PDF', 'A plain-language guide to the anxiety cycle.'],
    ['SUDS Rating Explained', 'exposure_preparation', 'patient', 'PDF', 'Using the 0–10 distress scale during practice.'],
    ['HRV & Physiological Context', 'wearable_guidance', 'clinician', 'PDF', 'Interpreting heart-rate and HRV context cautiously.'],
    ['Therapeutic Communication Tips', 'clinician_guide', 'clinician', 'PDF', 'Framing feedback around learning, not success/failure.'],
    ['Exposure Hierarchy Worksheet', 'worksheet', 'mixed', 'XLSX', 'Template for building a graded hierarchy.'],
    ['Session Reflection Sheet', 'reflection_prompt', 'patient', 'XLSX', 'Prompts for post-session reflection.'],
    ['Wearable Setup Guide', 'wearable_guidance', 'patient', 'PDF', 'Getting a good signal from the Q-Thera Band.'],
    ['Consent & Privacy Notice', 'consent_privacy', 'mixed', 'PDF', 'What data is captured and how it is used.'],
    ['Accessibility Options', 'accessibility', 'mixed', 'PDF', 'Adjusting the interface for comfort and access.']
  ]
  resources.forEach(([title, type, audience, format, desc], i) => {
    db.run(
      `INSERT INTO resources (id,title,description,type,audience,language,estimated_duration,author,review_status,file_reference,format,created_at,updated_at)
       VALUES (:id,:title,:desc,:type,:aud,'English',:dur,'Q-Thera Clinical Team',:status,NULL,:format,:now,:now)`,
      {
        ':id': `res-${i + 1}`,
        ':title': title,
        ':desc': desc,
        ':type': type,
        ':aud': audience,
        ':dur': format === 'PDF' ? '5–8 min read' : 'Template',
        ':status': i < 6 ? 'approved_for_patient_use' : 'reviewed',
        ':format': format,
        ':now': iso(daysAgo(30 - i))
      }
    )
  })
}

/* ------------------------------------------------------------------ */
/* Primary patient: Maya K. with a fully detailed exposure session.    */
/* ------------------------------------------------------------------ */
function seedMaya({ db }: SeedContext, clinicians: SeededClinicians): void {
  const patientId = 'pat-maya'
  const planId = 'plan-maya'
  const connectedAt = iso(daysAgo(60))
  db.run(
    `INSERT INTO patients (id,display_name,initials,pronouns,patient_reference,assigned_clinician_id,treatment_focus,current_plan_id,next_appointment_at,connected_at,status,consent_status,wearable_status,last_activity_at,created_at,updated_at)
     VALUES (:id,'Maya K.','MK','she/her','QT-8802',:clin,:focus,:plan,:appt,:connected,'active','current','connected',:last,:connected,:last)`,
    {
      ':id': patientId,
      ':clin': clinicians.elena,
      ':focus': 'Social anxiety — participation in small-group academic settings',
      ':plan': planId,
      ':appt': iso(daysAhead(3)),
      ':connected': connectedAt,
      ':last': iso(daysAgo(0))
    }
  )
  db.run(
    'INSERT INTO consents (id,patient_id,session_data,wearable_data,messaging,status,updated_at) VALUES (:id,:pid,1,1,1,\'current\',:now)',
    { ':id': newId('cons'), ':pid': patientId, ':now': iso(daysAgo(60)) }
  )
  db.run(
    `INSERT INTO exposure_plans (id,patient_id,title,treatment_focus,agreed_goal,current_hierarchy_position,status,review_date,created_by,created_at,updated_at)
     VALUES (:id,:pid,'Social Anxiety — Academic Participation','Social anxiety — participation in small-group academic settings','Increase participation in university seminars and reduce physiological avoidance of speaking in groups.',2,'active',:review,:by,:created,:updated)`,
    {
      ':id': planId,
      ':pid': patientId,
      ':review': iso(daysAhead(3)),
      ':by': clinicians.elena,
      ':created': iso(daysAgo(58)),
      ':updated': iso(daysAgo(2))
    }
  )

  const measurement = JSON.stringify({
    fearedPrediction: true,
    likelihoodBefore: true,
    preSessionSuds: true,
    midSessionSuds: true,
    eventMarkers: true,
    heartRate: true,
    hrv: true,
    signalQuality: true,
    postSessionSuds: true,
    likelihoodAfter: true,
    actualOutcome: true,
    learningReflection: true,
    safetyBehaviours: true,
    noteToClinician: true
  })

  const exercises: Array<[string, string, string, number, string, number]> = [
    // id, title, status, position, exposureType, attempts
    ['ex-maya-1', 'Sit in the front row of a lecture', 'completed', 1, 'in_vivo', 4],
    ['ex-maya-2', 'Ask one question during a small-group tutorial', 'active', 2, 'in_vivo', 3],
    ['ex-maya-3', 'Give a 5-minute presentation to a peer group', 'draft', 3, 'in_vivo', 0]
  ]
  exercises.forEach(([id, title, status, pos, etype, attempts], i) => {
    db.run(
      `INSERT INTO exposure_exercises (id,plan_id,patient_id,title,exposure_type,goal,description,patient_instructions,clinician_instructions,approved_boundaries,stopping_guidance,location_context,suggested_duration_minutes,repetition_target,due_date,hierarchy_position,estimated_difficulty,wearable_requirement,measurement_configuration,status,assigned_by,assigned_at,attempts_completed,last_attempt_at,created_at,updated_at)
       VALUES (:id,:plan,:pid,:title,:etype,:goal,:desc,:pinstr,:cinstr,:bounds,:stop,:loc,:dur,:rep,:due,:pos,:diff,:wear,:meas,:status,:by,:assigned,:attempts,:last,:created,:updated)`,
      {
        ':id': id,
        ':plan': planId,
        ':pid': patientId,
        ':title': title,
        ':etype': etype,
        ':goal': 'Practise participating even when noticing anxiety or uncertainty.',
        ':desc': 'Approach the agreed academic situation and remain engaged with the task.',
        ':pinstr': 'Notice the urge to avoid, and stay with the exercise for the agreed time.',
        ':cinstr': 'Observe safety behaviours (e.g. over-rehearsal). Encourage staying with discomfort.',
        ':bounds': 'One agreed action per session. Patient may pause but is encouraged to resume.',
        ':stop': 'If SUDS is intolerable for a sustained period, pause, ground, and decide together whether to continue.',
        ':loc': 'University seminar room',
        ':dur': 15,
        ':rep': 3,
        ':due': i === 1 ? iso(daysAhead(2)) : null,
        ':pos': pos,
        ':diff': 4 + i,
        ':wear': 'optional',
        ':meas': measurement,
        ':status': status,
        ':by': clinicians.elena,
        ':assigned': status === 'draft' ? null : iso(daysAgo(40 - i * 5)),
        ':attempts': attempts,
        ':last': status === 'draft' ? null : iso(daysAgo(i === 1 ? 0 : 10)),
        ':created': iso(daysAgo(58)),
        ':updated': iso(daysAgo(2))
      }
    )
  })

  // The primary detailed session (Maya · ex-maya-2), awaiting review.
  seedMayaPrimarySession(db, patientId, clinicians.elena)
  // Two earlier attempts of the same exercise for comparison + analytics.
  seedMayaEarlierSession(db, patientId, clinicians.elena, 'sess-maya-e1', daysAgo(10), 7, 9, 5, 70, 45, 640, 'reviewed')
  seedMayaEarlierSession(db, patientId, clinicians.elena, 'sess-maya-e2', daysAgo(20), 7, 9, 6, 75, 55, 520, 'reviewed')

  // Conversation + messages
  const convId = 'conv-maya'
  db.run('INSERT INTO conversations (id,patient_id,created_at) VALUES (:id,:pid,:now)', {
    ':id': convId,
    ':pid': patientId,
    ':now': iso(daysAgo(40))
  })
  const messages: Array<[boolean, string, number]> = [
    [false, 'I completed the tutorial exercise. I wanted to leave before speaking, but I stayed and asked the question.', 2],
    [true, 'Thank you for recording that. You marked an urge to leave before asking the question. What helped you remain in the room?', 2],
    [false, 'I reminded myself it would be over soon, and that the worst thing I imagined had not happened before.', 1]
  ]
  messages.forEach(([fromClinician, body, ago], i) => {
    db.run(
      `INSERT INTO messages (id,conversation_id,sender_id,receiver_id,is_from_clinician,body,created_at,read_at,linked_session_id,linked_exercise_id,status)
       VALUES (:id,:cid,:sender,:receiver,:fc,:body,:now,:read,:sid,NULL,'sent')`,
      {
        ':id': `msg-maya-${i}`,
        ':cid': convId,
        ':sender': fromClinician ? clinicians.elena : patientId,
        ':receiver': fromClinician ? patientId : clinicians.elena,
        ':fc': fromClinician ? 1 : 0,
        ':body': body,
        ':now': iso(at(daysAgo(ago), i * 300)),
        ':read': fromClinician ? iso(daysAgo(ago)) : i === 0 ? null : iso(daysAgo(ago)),
        ':sid': i === 0 ? 'sess-maya-primary' : null
      }
    )
  })

  // Notes on Maya's primary session
  db.run(
    `INSERT INTO clinician_notes (id,patient_id,session_id,exercise_id,author_id,note_type,content,visibility,anchor_elapsed_seconds,version,created_at,updated_at)
     VALUES (:id,:pid,:sid,'ex-maya-2',:by,'session_review',:content,'clinical_team_only',307,1,:now,:now)`,
    {
      ':id': 'note-maya-1',
      ':pid': patientId,
      ':sid': 'sess-maya-primary',
      ':by': clinicians.elena,
      ':content':
        'Heart rate remained elevated while Maya completed the agreed action. Discuss over-rehearsal as a safety behaviour at next appointment.',
      ':now': iso(daysAgo(1))
    }
  )

  // Notifications for Elena
  const notifs: Array<[string, string, string]> = [
    ['review_required', 'Session awaiting review', 'Maya K. submitted a reflection for “Ask one question during a small-group tutorial”.'],
    ['patient_message', 'New patient message', 'Maya K. sent a message about the tutorial exercise.'],
    ['appointment', 'Appointment soon', 'Maya K. appointment is scheduled in 3 days.']
  ]
  notifs.forEach(([type, title, message], i) => {
    db.run(
      `INSERT INTO notifications (id,user_id,type,title,message,related_entity_type,related_entity_id,created_at,read_at)
       VALUES (:id,:uid,:type,:title,:msg,'session','sess-maya-primary',:now,NULL)`,
      {
        ':id': `ntf-${i}`,
        ':uid': clinicians.elena,
        ':type': type,
        ':title': title,
        ':msg': message,
        ':now': iso(daysAgo(1))
      }
    )
  })
}

function seedMayaPrimarySession(db: Db, patientId: string, clinicianId: string): void {
  const sessionId = 'sess-maya-primary'
  const duration = 754 // 12:34
  const startedAt = daysAgo(1)
  db.run(
    `INSERT INTO exposure_sessions (id,patient_id,exercise_id,clinician_id,started_at,ended_at,duration_seconds,status,completion_reason,current_phase,prediction_text,likelihood_before,likelihood_after,suds_start,suds_peak,suds_end,actual_outcome,learning_statement,note_to_clinician,reflection_status,review_status,reviewed_by,reviewed_at,wearable_mode,data_source,data_quality,sync_status,patient_requested_review,is_simulated,baseline_heart_rate,peak_heart_rate,ending_heart_rate,created_at,updated_at)
     VALUES (:id,:pid,'ex-maya-2',:clin,:start,:end,:dur,'completed','completed_as_planned','reflection',:pred,80,35,6,8,4,:outcome,:learning,:note,'submitted','awaiting_review',NULL,NULL,'optional','simulated','good','local_only',1,1,84,118,94,:start,:end)`,
    {
      ':id': sessionId,
      ':pid': patientId,
      ':clin': clinicianId,
      ':start': iso(startedAt),
      ':end': iso(at(startedAt, duration)),
      ':dur': duration,
      ':pred': 'I will stumble over my words and everyone will think I am foolish.',
      ':outcome': 'Nobody laughed. The lecturer answered normally.',
      ':learning': 'I can speak even when my heart is racing.',
      ':note': 'I rehearsed the question several times before I spoke.'
    }
  )
  db.run(
    `INSERT INTO reflections (id,session_id,actual_outcome,feared_outcome_occurred,likelihood_after,post_session_suds,learning,safety_behaviours,note_to_clinician,submitted_at,status)
     VALUES (:id,:sid,:outcome,0,35,4,:learning,:safety,:note,:now,'submitted')`,
    {
      ':id': newId('refl'),
      ':sid': sessionId,
      ':outcome': 'Nobody laughed. The lecturer answered normally.',
      ':learning': 'I can speak even when my heart is racing.',
      ':safety': 'Rehearsed the question several times before speaking.',
      ':note': 'I would like to discuss why I rehearsed so much.',
      ':now': iso(at(startedAt, duration + 120))
    }
  )
  db.run(
    'INSERT INTO safety_behaviours (id,session_id,description,frequency,source) VALUES (:id,:sid,:desc,\'once\',\'patient_self_report\')',
    { ':id': newId('sb'), ':sid': sessionId, ':desc': 'Rehearsed the question several times before speaking.' }
  )

  // Marked events
  const events: Array<[string, number, string]> = [
    ['urge_to_escape', 250, ''], // 04:10
    ['stayed_with_exercise', 305, ''], // 05:05
    ['surprising_moment', 380, 'The lecturer responded warmly.'] // 06:20
  ]
  events.forEach(([type, elapsed, note]) => {
    db.run(
      `INSERT INTO session_events (id,session_id,event_type,event_time,elapsed_seconds,suds_value,note,source)
       VALUES (:id,:sid,:type,:time,:elapsed,NULL,:note,'patient_self_report')`,
      {
        ':id': newId('evt'),
        ':sid': sessionId,
        ':type': type,
        ':time': iso(at(startedAt, elapsed)),
        ':elapsed': elapsed,
        ':note': note
      }
    )
  })

  // SUDS ratings across phases
  const suds: Array<[number, number, string]> = [
    [6, 0, 'baseline'],
    [7, 120, 'exposure'],
    [8, 310, 'exposure'],
    [7, 470, 'exposure'],
    [5, 620, 'recovery'],
    [4, 740, 'recovery']
  ]
  suds.forEach(([value, elapsed, phase]) => {
    db.run(
      `INSERT INTO suds_ratings (id,session_id,value,phase,recorded_at,elapsed_seconds,source)
       VALUES (:id,:sid,:value,:phase,:time,:elapsed,'patient_self_report')`,
      {
        ':id': newId('suds'),
        ':sid': sessionId,
        ':value': value,
        ':phase': phase,
        ':time': iso(at(startedAt, elapsed)),
        ':elapsed': elapsed
      }
    )
  })

  // Physiological samples — baseline 84 → peak 118 → ending 94, with a short
  // poor-contact window (limited quality + a couple of missing samples) and
  // occasional HRV (RMSSD) values.
  const samples = generateHeartRateSeries(duration)
  samples.forEach((s, i) => {
    db.run(
      `INSERT INTO physiological_samples (id,session_id,recorded_at,elapsed_seconds,heart_rate,hrv_metric_name,hrv_value,signal_quality,recording_condition,data_source,is_simulated)
       VALUES (:id,:sid,:time,:elapsed,:hr,:hrvName,:hrv,:quality,:cond,'simulated',1)`,
      {
        ':id': `phys-maya-${i}`,
        ':sid': sessionId,
        ':time': iso(at(startedAt, s.elapsed)),
        ':elapsed': s.elapsed,
        ':hr': s.heartRate,
        ':hrvName': s.hrv !== null ? 'RMSSD' : null,
        ':hrv': s.hrv,
        ':quality': s.quality,
        ':cond': s.condition
      }
    )
  })
}

interface HrSample {
  elapsed: number
  heartRate: number | null
  hrv: number | null
  quality: 'good' | 'fair' | 'limited'
  condition: string
}

// Deterministic pseudo-random so the seeded chart looks the same each run.
function generateHeartRateSeries(duration: number): HrSample[] {
  const samples: HrSample[] = []
  const step = 20
  let seed = 42
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    return (seed % 1000) / 1000
  }
  for (let t = 0; t <= duration; t += step) {
    const frac = t / duration
    // Rise from 84 baseline to ~118 mid-exposure, settle to ~94.
    let base: number
    if (frac < 0.16) base = 84 + frac * 40
    else if (frac < 0.55) base = 92 + (frac - 0.16) * 66
    else base = 118 - (frac - 0.55) * 55
    const jitter = (rand() - 0.5) * 6
    let heartRate: number | null = Math.round(base + jitter)
    let quality: HrSample['quality'] = 'good'
    let condition = 'Seated, band snug'

    // Poor-contact window ~03:40–04:20: limited quality, two missing samples.
    if (t >= 220 && t <= 260) {
      quality = 'limited'
      condition = 'Movement / limited contact'
      if (t === 240 || t === 220) heartRate = null
    }
    const hrv = t % 120 === 0 ? Math.round(28 + (rand() - 0.5) * 12) : null
    samples.push({ elapsed: t, heartRate, hrv, quality, condition })
  }
  return samples
}

function seedMayaEarlierSession(
  db: Db,
  patientId: string,
  clinicianId: string,
  sessionId: string,
  startedAt: Date,
  sudsStart: number,
  sudsPeak: number,
  sudsEnd: number,
  likelihoodBefore: number,
  likelihoodAfter: number,
  duration: number,
  reviewStatus: string
): void {
  db.run(
    `INSERT INTO exposure_sessions (id,patient_id,exercise_id,clinician_id,started_at,ended_at,duration_seconds,status,completion_reason,current_phase,prediction_text,likelihood_before,likelihood_after,suds_start,suds_peak,suds_end,actual_outcome,learning_statement,note_to_clinician,reflection_status,review_status,reviewed_by,reviewed_at,wearable_mode,data_source,data_quality,sync_status,patient_requested_review,is_simulated,baseline_heart_rate,peak_heart_rate,ending_heart_rate,created_at,updated_at)
     VALUES (:id,:pid,'ex-maya-2',:clin,:start,:end,:dur,'completed','completed_as_planned','reflection',:pred,:lb,:la,:ss,:sp,:se,:outcome,:learning,'','submitted',:review,:by,:reviewedAt,'optional','simulated','good','synced',0,1,86,:peakHr,96,:start,:end)`,
    {
      ':id': sessionId,
      ':pid': patientId,
      ':clin': clinicianId,
      ':start': iso(startedAt),
      ':end': iso(at(startedAt, duration)),
      ':dur': duration,
      ':pred': 'I will stumble over my words and everyone will think I am foolish.',
      ':lb': likelihoodBefore,
      ':la': likelihoodAfter,
      ':ss': sudsStart,
      ':sp': sudsPeak,
      ':se': sudsEnd,
      ':outcome': 'I hesitated but the group was patient.',
      ':learning': 'Staying a little longer each time feels more possible.',
      ':review': reviewStatus,
      ':by': reviewStatus === 'reviewed' ? clinicianId : null,
      ':reviewedAt': reviewStatus === 'reviewed' ? iso(at(startedAt, duration + 3600)) : null,
      ':peakHr': 112
    }
  )
  db.run(
    `INSERT INTO reflections (id,session_id,actual_outcome,feared_outcome_occurred,likelihood_after,post_session_suds,learning,safety_behaviours,note_to_clinician,submitted_at,status)
     VALUES (:id,:sid,:outcome,0,:la,:se,:learning,'Looked at notes while speaking.','',:now,'submitted')`,
    {
      ':id': newId('refl'),
      ':sid': sessionId,
      ':outcome': 'I hesitated but the group was patient.',
      ':la': likelihoodAfter,
      ':se': sudsEnd,
      ':learning': 'Staying a little longer each time feels more possible.',
      ':now': iso(at(startedAt, duration + 120))
    }
  )
  // A few SUDS + HR points for comparison overlays.
  const points = [
    [sudsStart, 0, 'baseline', 86],
    [sudsPeak, Math.round(duration * 0.4), 'exposure', 112],
    [sudsEnd, duration - 20, 'recovery', 96]
  ] as const
  points.forEach(([value, elapsed, phase, hr], i) => {
    db.run(
      `INSERT INTO suds_ratings (id,session_id,value,phase,recorded_at,elapsed_seconds,source) VALUES (:id,:sid,:v,:p,:t,:e,'patient_self_report')`,
      { ':id': newId('suds'), ':sid': sessionId, ':v': value, ':p': phase, ':t': iso(at(startedAt, elapsed)), ':e': elapsed }
    )
    db.run(
      `INSERT INTO physiological_samples (id,session_id,recorded_at,elapsed_seconds,heart_rate,hrv_metric_name,hrv_value,signal_quality,recording_condition,data_source,is_simulated)
       VALUES (:id,:sid,:t,:e,:hr,NULL,NULL,'good','Seated','simulated',1)`,
      { ':id': `${sessionId}-phys-${i}`, ':sid': sessionId, ':t': iso(at(startedAt, elapsed)), ':e': elapsed, ':hr': hr }
    )
  })
}

/* ------------------------------------------------------------------ */
/* Additional cohort with varied states.                               */
/* ------------------------------------------------------------------ */
function seedCohort({ db }: SeedContext, clinicians: SeededClinicians): void {
  interface CohortPatient {
    name: string
    focus: string
    clinician: string
    status: string
    consent: string
    wearable: string
    exposureType: string
    sessionStatus: string
    reviewStatus: string
    reflection: string
    dataQuality: string
    requestedReview: boolean
    appointmentInDays: number | null
  }
  const cohort: CohortPatient[] = [
    { name: 'Kojo P.', focus: 'Contamination-related OCD', clinician: clinicians.team[0], status: 'active', consent: 'current', wearable: 'connected', exposureType: 'exposure_response_prevention', sessionStatus: 'completed', reviewStatus: 'awaiting_review', reflection: 'submitted', dataQuality: 'good', requestedReview: false, appointmentInDays: 5 },
    { name: 'Abena D.', focus: 'Public speaking anxiety', clinician: clinicians.team[0], status: 'active', consent: 'current', wearable: 'connected', exposureType: 'in_vivo', sessionStatus: 'ended_early', reviewStatus: 'awaiting_review', reflection: 'partial', dataQuality: 'limited', requestedReview: true, appointmentInDays: 2 },
    { name: 'Akosua M.', focus: 'Panic-related interoceptive fear', clinician: clinicians.team[1], status: 'active', consent: 'current', wearable: 'low_battery', exposureType: 'interoceptive', sessionStatus: 'completed', reviewStatus: 'reviewed', reflection: 'submitted', dataQuality: 'fair', requestedReview: false, appointmentInDays: 8 },
    { name: 'Kwame T.', focus: 'Specific phobia — heights', clinician: clinicians.team[1], status: 'active', consent: 'pending', wearable: 'disconnected', exposureType: 'in_vivo', sessionStatus: 'reflection_pending', reviewStatus: 'awaiting_review', reflection: 'pending', dataQuality: 'unavailable', requestedReview: false, appointmentInDays: null },
    { name: 'Yaa B.', focus: 'Generalised worry', clinician: clinicians.elena, status: 'active', consent: 'current', wearable: 'connected', exposureType: 'imaginal', sessionStatus: 'completed', reviewStatus: 'follow_up_required', reflection: 'submitted', dataQuality: 'good', requestedReview: true, appointmentInDays: 4 },
    { name: 'Kwadwo A.', focus: 'Social anxiety — workplace', clinician: clinicians.elena, status: 'active', consent: 'current', wearable: 'connected', exposureType: 'in_vivo', sessionStatus: 'completed', reviewStatus: 'reviewed', reflection: 'submitted', dataQuality: 'good', requestedReview: false, appointmentInDays: 10 },
    { name: 'Jordan P.', focus: 'Health-related checking (OCD)', clinician: clinicians.team[0], status: 'on_hold', consent: 'withdrawn', wearable: 'not_provisioned', exposureType: 'exposure_response_prevention', sessionStatus: 'completed', reviewStatus: 'reviewed', reflection: 'submitted', dataQuality: 'fair', requestedReview: false, appointmentInDays: null },
    { name: 'Samuel A.', focus: 'Driving-related anxiety', clinician: clinicians.team[1], status: 'active', consent: 'current', wearable: 'connected', exposureType: 'in_vivo', sessionStatus: 'completed', reviewStatus: 'awaiting_review', reflection: 'submitted', dataQuality: 'good', requestedReview: false, appointmentInDays: 6 }
  ]

  cohort.forEach((c, idx) => {
    const patientId = `pat-cohort-${idx}`
    const planId = `plan-cohort-${idx}`
    const exerciseId = `ex-cohort-${idx}`
    const sessionId = `sess-cohort-${idx}`
    const connectedAt = iso(daysAgo(50 - idx))
    db.run(
      `INSERT INTO patients (id,display_name,initials,pronouns,patient_reference,assigned_clinician_id,treatment_focus,current_plan_id,next_appointment_at,connected_at,status,consent_status,wearable_status,last_activity_at,created_at,updated_at)
       VALUES (:id,:name,:initials,'',:ref,:clin,:focus,:plan,:appt,:connected,:status,:consent,:wearable,:last,:connected,:last)`,
      {
        ':id': patientId,
        ':name': c.name,
        ':initials': initialsFromName(c.name),
        ':ref': `QT-${1000 + idx}`,
        ':clin': c.clinician,
        ':focus': c.focus,
        ':plan': planId,
        ':appt': c.appointmentInDays !== null ? iso(daysAhead(c.appointmentInDays)) : null,
        ':connected': connectedAt,
        ':status': c.status,
        ':consent': c.consent,
        ':wearable': c.wearable,
        ':last': iso(daysAgo(idx % 7))
      }
    )
    db.run(
      'INSERT INTO consents (id,patient_id,session_data,wearable_data,messaging,status,updated_at) VALUES (:id,:pid,1,:w,1,:status,:now)',
      { ':id': newId('cons'), ':pid': patientId, ':w': c.consent === 'withdrawn' ? 0 : 1, ':status': c.consent, ':now': connectedAt }
    )
    db.run(
      `INSERT INTO exposure_plans (id,patient_id,title,treatment_focus,agreed_goal,current_hierarchy_position,status,review_date,created_by,created_at,updated_at)
       VALUES (:id,:pid,:title,:focus,:goal,1,:status,:review,:by,:created,:created)`,
      {
        ':id': planId,
        ':pid': patientId,
        ':title': `${c.focus} plan`,
        ':focus': c.focus,
        ':goal': 'Reduce avoidance and test feared predictions in graded steps.',
        ':status': c.status === 'on_hold' ? 'paused' : 'active',
        ':review': c.appointmentInDays !== null ? iso(daysAhead(c.appointmentInDays)) : null,
        ':by': c.clinician,
        ':created': connectedAt
      }
    )
    db.run(
      `INSERT INTO exposure_exercises (id,plan_id,patient_id,title,exposure_type,goal,description,patient_instructions,clinician_instructions,approved_boundaries,stopping_guidance,location_context,suggested_duration_minutes,repetition_target,due_date,hierarchy_position,estimated_difficulty,wearable_requirement,measurement_configuration,status,assigned_by,assigned_at,attempts_completed,last_attempt_at,created_at,updated_at)
       VALUES (:id,:plan,:pid,:title,:etype,'Reduce avoidance in a graded step.','','','','','','',15,3,:due,1,5,'optional','{}',:status,:by,:assigned,1,:last,:created,:created)`,
      {
        ':id': exerciseId,
        ':plan': planId,
        ':pid': patientId,
        ':title': `${c.focus} — first exposure step`,
        ':etype': c.exposureType,
        ':due': c.appointmentInDays !== null ? iso(daysAhead(c.appointmentInDays - 1)) : null,
        ':status': c.status === 'on_hold' ? 'paused' : 'active',
        ':by': c.clinician,
        ':assigned': connectedAt,
        ':last': iso(daysAgo(idx % 7)),
        ':created': connectedAt
      }
    )
    const startedAt = daysAgo(idx % 7)
    const duration = 480 + idx * 25
    db.run(
      `INSERT INTO exposure_sessions (id,patient_id,exercise_id,clinician_id,started_at,ended_at,duration_seconds,status,completion_reason,current_phase,prediction_text,likelihood_before,likelihood_after,suds_start,suds_peak,suds_end,actual_outcome,learning_statement,note_to_clinician,reflection_status,review_status,reviewed_by,reviewed_at,wearable_mode,data_source,data_quality,sync_status,patient_requested_review,is_simulated,baseline_heart_rate,peak_heart_rate,ending_heart_rate,created_at,updated_at)
       VALUES (:id,:pid,:eid,:clin,:start,:end,:dur,:status,:reason,'reflection',:pred,:lb,:la,:ss,:sp,:se,:outcome,:learning,:note,:refl,:review,:by,:reviewedAt,:wear,:src,:dq,:sync,:prr,1,82,110,92,:start,:end)`,
      {
        ':id': sessionId,
        ':pid': patientId,
        ':eid': exerciseId,
        ':clin': c.clinician,
        ':start': iso(startedAt),
        ':end': iso(at(startedAt, duration)),
        ':dur': duration,
        ':status': c.sessionStatus,
        ':reason': c.sessionStatus === 'ended_early' ? 'ended_early_by_patient' : 'completed_as_planned',
        ':pred': 'The feared outcome will happen and I will not cope.',
        ':lb': 70,
        ':la': c.reflection === 'submitted' ? 40 : null,
        ':ss': 6,
        ':sp': 8,
        ':se': c.reflection === 'submitted' ? 4 : null,
        ':outcome': c.reflection === 'submitted' ? 'The feared outcome did not occur as expected.' : '',
        ':learning': c.reflection === 'submitted' ? 'I managed to stay with the task for longer than before.' : '',
        ':note': c.requestedReview ? 'I was unsure whether to continue.' : '',
        ':refl': c.reflection,
        ':review': c.reviewStatus,
        ':by': c.reviewStatus === 'reviewed' ? c.clinician : null,
        ':reviewedAt': c.reviewStatus === 'reviewed' ? iso(at(startedAt, duration + 7200)) : null,
        ':wear': c.wearable === 'connected' ? 'optional' : 'not_used',
        ':src': c.wearable === 'connected' ? 'simulated' : 'patient_self_report',
        ':dq': c.dataQuality,
        ':sync': c.dataQuality === 'unavailable' ? 'failed' : 'synced',
        ':prr': c.requestedReview ? 1 : 0
      }
    )
    if (c.reflection !== 'pending') {
      db.run(
        `INSERT INTO reflections (id,session_id,actual_outcome,feared_outcome_occurred,likelihood_after,post_session_suds,learning,safety_behaviours,note_to_clinician,submitted_at,status)
         VALUES (:id,:sid,:outcome,0,:la,:se,:learning,'','',:now,:status)`,
        {
          ':id': newId('refl'),
          ':sid': sessionId,
          ':outcome': c.reflection === 'submitted' ? 'The feared outcome did not occur as expected.' : '',
          ':la': c.reflection === 'submitted' ? 40 : null,
          ':se': c.reflection === 'submitted' ? 4 : null,
          ':learning': c.reflection === 'submitted' ? 'I stayed with the task for longer than before.' : '',
          ':now': iso(at(startedAt, duration + 200)),
          ':status': c.reflection
        }
      )
    }
    // A couple of SUDS + HR points so cohort sessions render a chart too.
    const cohortPoints: Array<[number, number, string, number]> = [
      [6, 0, 'baseline', 82],
      [8, Math.round(duration * 0.45), 'exposure', 110],
      [c.reflection === 'submitted' ? 4 : 6, duration - 15, 'recovery', 92]
    ]
    cohortPoints.forEach((pt, i) => {
      const [value, elapsed, phase, hr] = pt as [number, number, string, number]
      db.run(
        `INSERT INTO suds_ratings (id,session_id,value,phase,recorded_at,elapsed_seconds,source) VALUES (:id,:sid,:v,:p,:t,:e,'patient_self_report')`,
        { ':id': newId('suds'), ':sid': sessionId, ':v': value, ':p': phase, ':t': iso(at(startedAt, elapsed)), ':e': elapsed }
      )
      if (c.wearable === 'connected') {
        db.run(
          `INSERT INTO physiological_samples (id,session_id,recorded_at,elapsed_seconds,heart_rate,hrv_metric_name,hrv_value,signal_quality,recording_condition,data_source,is_simulated)
           VALUES (:id,:sid,:t,:e,:hr,NULL,NULL,:q,'Seated','simulated',1)`,
          { ':id': `${sessionId}-phys-${i}`, ':sid': sessionId, ':t': iso(at(startedAt, elapsed)), ':e': elapsed, ':hr': hr, ':q': c.dataQuality === 'limited' ? 'limited' : 'good' }
        )
      }
    })

    // Conversation shell so Messages screen shows the cohort too.
    db.run('INSERT INTO conversations (id,patient_id,created_at) VALUES (:id,:pid,:now)', {
      ':id': `conv-cohort-${idx}`,
      ':pid': patientId,
      ':now': connectedAt
    })
    if (idx % 2 === 0) {
      db.run(
        `INSERT INTO messages (id,conversation_id,sender_id,receiver_id,is_from_clinician,body,created_at,read_at,linked_session_id,linked_exercise_id,status)
         VALUES (:id,:cid,:pid,:clin,0,:body,:now,NULL,NULL,NULL,'sent')`,
        {
          ':id': `msg-cohort-${idx}`,
          ':cid': `conv-cohort-${idx}`,
          ':pid': patientId,
          ':clin': c.clinician,
          ':body': 'Thank you, that was helpful.',
          ':now': iso(daysAgo(idx % 7))
        }
      )
    }
  })
}
