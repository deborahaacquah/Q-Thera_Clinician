export const APP_NAME = 'Q-Thera Clinician'
export const APP_ID = 'com.qthera.clinician'
export const DB_FILE_NAME = 'qthera-clinician.sqlite'
export const SCHEMA_VERSION = 1

// Prototype demo credentials — documented in the README. Not real secrets.
export const DEMO = {
  email: 'elena@qthera.demo',
  password: 'Demo1234!',
  twoFactorCode: '246810',
  organisationName: 'Q-Thera Therapy Centre',
  organisationId: 'org-qthera-centre'
} as const

export const SESSION_TTL_MINUTES = 120

// The persistent clinical-safety banner shown on patient screens.
export const CLINICAL_SAFETY_BANNER =
  'Q-Thera organises session information for clinician review. It does not generate diagnoses or treatment decisions.'

export const SIMULATED_DATA_LABEL = 'Prototype / Simulated Data'

export const MESSAGING_DISCLAIMER =
  'Messages may not be reviewed immediately. Q-Thera is not an emergency service.'

export const REPORT_FOOTER =
  'Q-Thera information supports clinical discussion and should not be interpreted as an automated diagnosis or treatment recommendation.'
