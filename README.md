# Q-Thera Clinician

A clinician-facing **desktop application** for reviewing clinician-guided **exposure therapy** practice. It brings together three layers of information for each session — **what the patient expected**, **what they reported and did**, and **what the body signal showed** — so a clinician can review guided exposure practice between appointments.

Built with **Electron + React + TypeScript**. Part of the Q-Thera product ecosystem (the patient mobile app is a separate product); this desktop app is the more analytical, structured, information-dense clinician surface.

> **Clinical positioning.** Q-Thera organises session information for clinician review. It does **not** generate diagnoses or treatment decisions, does **not** detect anxiety or panic, and does **not** classify sessions as successful or unsuccessful. Physiological data is presented as *context* only. All clinical interpretation stays with the clinician.

---

## Table of contents

- [Demo credentials](#demo-credentials)
- [Technical stack](#technical-stack)
- [Electron architecture & security](#electron-architecture--security)
- [Data persistence](#data-persistence)
- [Folder structure](#folder-structure)
- [Installation](#installation)
- [Development commands](#development-commands)
- [Windows notes (PowerShell / Git Bash)](#windows-notes)
- [Testing](#testing)
- [Packaging](#packaging)
- [Screens implemented](#screens-implemented)
- [Role-based access](#role-based-access)
- [Simulated-data labelling](#simulated-data-labelling)
- [Accessibility](#accessibility)
- [Privacy & known limitations](#privacy--known-limitations)
- [Future integration points](#future-integration-points)
- [Troubleshooting](#troubleshooting)

---

## Demo credentials

| Field | Value |
| --- | --- |
| Organisation | **Q-Thera Therapy Centre** |
| Work email | **elena@qthera.demo** |
| Password | **Demo1234!** |
| Two-factor code | **246810** |

The sign-in form is pre-filled with these values in the prototype. Authentication is **local and mocked** — no external identity provider is contacted.

---

## Technical stack

- **Electron 33**, **electron-vite 2** (Vite 5), **electron-builder 25**
- **React 18** + **TypeScript 5.6**
- **React Router 6** (hash router), **Zustand** (stores), **TanStack Query** (data) + **TanStack Table** (tables)
- **React Hook Form** + **Zod** (forms & validation; Zod also validates every IPC payload)
- **Recharts** (accessible charts), **Radix UI** (accessible primitives), **Lucide** (icons)
- **Tailwind CSS** with a central design-token layer (`src/renderer/src/theme/tokens.css`)
- **sql.js** (SQLite compiled to WebAssembly) for local persistence
- **Vitest** + **React Testing Library** (unit/component/integration), **Playwright** (`_electron`) for end-to-end
- **ESLint** + **Prettier**

### Why sql.js instead of better-sqlite3?

`better-sqlite3` is a native module and requires a C++ toolchain to compile. This build environment (Node 26, Windows, no Visual Studio Build Tools) cannot compile it, and no prebuilt binary exists for Node 26. **sql.js is genuine SQLite** (the C library compiled to WebAssembly): the same SQL, the same schema, the same migrations — but with **zero native compilation**, so the app runs anywhere. The repository layer is deliberately storage-agnostic (`all/get/run`), so a `better-sqlite3` driver can be dropped in where a toolchain is available without touching the repositories, services or UI.

---

## Electron architecture & security

Three strictly separated layers:

```
Main process  ──  app lifecycle, SQLite (sql.js), repositories, services,
                  IPC handlers, report/PDF generation, auth session, audit log
     │
Preload       ──  contextBridge: a minimal, typed, allowlisted `window.qthera` API
     │
Renderer      ──  React UI, routing, forms, tables, charts, view state
```

**BrowserWindow hardening** (`src/main/index.ts`, `src/main/security/`):

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`
- Strict **Content-Security-Policy** (relaxed only for Vite HMR in dev)
- `will-navigate` blocked for any non-app URL; `setWindowOpenHandler` denies all popups; `will-attach-webview` prevented
- External links only open via a **validated allowlist** (`openExternalSafely`) — arbitrary URLs are refused
- No generic `invoke(channel, payload)` surface. The preload wires **exactly** the allowlisted channels in `src/shared/ipc/channels.ts`

**Typed IPC contract** shared across all three layers:

- `src/shared/ipc/api.ts` — the `QTheraApi` interface exposed as `window.qthera`
- `src/shared/validation/schemas.ts` — a **Zod schema per request payload**, validated in the main process before any work
- `src/shared/ipc/result.ts` — every handler returns a structured `IpcResult<T>` (`{ ok, data }` or `{ ok:false, error:{ code, message, recoverable, details } }`), so failures are typed values, not thrown across the bridge

**Role-based authorisation is enforced in the main process**, not just the UI. Every sensitive handler re-checks the caller's role via `roleHasPermission()`; hiding a button is never the security boundary. Physiological data is stripped from session detail for roles lacking `view_physiological_data`.

**Redacted logging** (`src/main/logging/logger.ts`): structured events only, with patient content fields (notes, messages, reflections, names, learning statements) scrubbed before anything reaches stdout. **Audit entries** are written for sensitive actions (patient viewed, session opened, exercise assigned, note added, report exported, permission changed, …).

---

## Data persistence

- Local **SQLite** database via sql.js, written to Electron's `userData` directory as `qthera-clinician.sqlite` (override with `QTHERA_DB_PATH`).
- **Versioned migrations** in `src/main/database/schema.ts`, applied and recorded in a `schema_migrations` table on startup.
- **Repository pattern** (`src/main/repositories/`) over a storage-agnostic `Db` wrapper; a **service layer** sits above it.
- **Seed data** (`src/main/database/seed.ts`) loads automatically on first launch: the Q-Thera Therapy Centre, Dr. Elena Mensah + a 7-person team, the primary patient **Maya K.** with a fully detailed exposure session, and a cohort of 8 additional patients with varied exposure types, session/reflection/review/consent/data-quality states.
- The primary session mirrors the specification exactly: prediction *"I will stumble over my words…"*, likelihood 80% → 35%, SUDS 6 → peak 8 → 4, duration 12:34, heart rate baseline 84 / peak 118 / ending 94 bpm, three marked events (urge to escape 04:10, stayed with exercise 05:05, something surprised me 06:20), a short poor-contact window and a couple of missing samples, optional HRV (RMSSD), all flagged **Prototype / Simulated Data**.

Prototype credentials are hashed with scrypt (`src/main/security/password.ts`) — passwords are never stored in plaintext, even in the prototype.

---

## Folder structure

```
src/
  main/                 Electron main process
    database/           sql.js wrapper, schema/migrations, seed, ids
    repositories/       PatientRepository, SessionRepository, … + mappers
    services/           app context, auth service
    reports/            report preview builder + HTML→PDF
    security/           password hashing, window/CSP/navigation hardening
    ipc/                registerIpcHandlers (validation + authz + audit)
    logging/            redacted logger
    config/             window-state persistence
    windows/            application menu
    index.ts            bootstrap (+ headless --db-task mode)
  preload/              typed contextBridge (window.qthera) + index.d.ts
  renderer/
    index.html
    src/
      app/              App + route table
      layouts/          AppShell (sidebar + top bar + Ctrl+K)
      features/         auth, overview, review-queue, patients, exposure-plans,
                        exercises, sessions, analytics, messages, resources,
                        reports, team, settings, notifications
      components/       common, navigation, tables, charts, feedback
      hooks/            TanStack Query hooks
      stores/           Zustand auth + settings stores
      services/         IPC client (unwrap IpcResult)
      theme/            design tokens + Tailwind entry
      tests/            vitest setup
  shared/               domain models/enums, permissions, IPC contract,
                        Zod schemas, constants, utilities  (no platform code)
resources/icons/        icon.ico / icon.png (generated placeholder)
scripts/                db-cli.mjs, make-icon.mjs
tests/                  unit/ integration/ e2e/
```

The `shared/` layer contains **no platform-specific code** and depends on **no React Native code** — a clean boundary between the domain and the Electron/React UI.

---

## Installation

Requires Node 18+ (developed on Node 26) and npm.

```bash
npm install
```

If Electron's binary did not download during install (npm may block post-install scripts), fetch it explicitly:

```bash
node node_modules/electron/install.js
```

---

## Development commands

```bash
npm run dev            # launch the app with hot reload (electron-vite dev)
npm run build          # type-aware production build of main/preload/renderer
npm run typecheck      # tsc for both node and web projects
npm run lint           # ESLint
npm run format         # Prettier
npm run test           # Vitest (unit + component + integration)
npm run test:watch     # Vitest watch mode
npm run test:e2e       # Playwright Electron end-to-end
npm run db:migrate     # build, then run migrations (headless Electron task)
npm run db:seed        # build, then seed the database
npm run db:reset       # build, then drop + recreate + seed
npm run package:win    # build + produce Windows installer & portable exe
```

---

## Windows notes

**PowerShell execution-policy error** (`npm.ps1 cannot be loaded because running scripts is disabled`):

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

or invoke via the `.cmd` shim: `npm.cmd run dev`.

**Command Prompt / PowerShell / Git Bash** all work. The commands above are identical across shells (in Git Bash use them as-is).

---

## Testing

| Layer | Location | What it covers |
| --- | --- | --- |
| Unit | `tests/unit/` | permission matrix, Zod schemas & defaults, timeline transforms (neutral language, no "anxiety"/"success"), formatting, logger redaction |
| Component | `src/renderer/src/**/*.test.tsx` | `StatusPill` never renders severe states as red danger, simulated-data badge visible, metric cards |
| Integration | `tests/integration/` | real sql.js DB: seed, patient search, session-detail bundle (phase bands, poor-contact + missing samples), descriptive analytics (no score/rank), audit + mark-reviewed, note persistence |
| End-to-end | `tests/e2e/` | Playwright launches the built Electron app and runs the full clinician flow (below), plus **security posture**: no `require`/`process` in the renderer, invalid IPC payloads rejected by Zod, unapproved external URLs blocked |

**E2E flow:** sign in → two-factor → Overview → open the primary session → toggle a chart layer → add a time-stamped note → mark reviewed → Three-Layer Review → Messages → generate a report preview → sign out.

```bash
npm run test        # 36 unit/component/integration tests
npm run test:e2e    # Playwright Electron E2E
```

---

## Packaging

```bash
npm run package:win
```

Output (in `release/`):

- **`Q-Thera Clinician-0.1.0-x64.exe`** — NSIS installer (choose install dir, Start-menu + desktop shortcuts, uninstall entry)
- **`Q-Thera Clinician-0.1.0-portable.exe`** — portable single-file executable
- **`release/win-unpacked/Q-Thera Clinician.exe`** — unpacked build

App id `com.qthera.clinician`, product name **Q-Thera Clinician**. Config in `electron-builder.yml`. macOS (dmg) and Linux (AppImage) targets are configured for the future. The build is **unsigned** (no code-signing certificate); signing metadata is where a real certificate would be wired.

---

## Screens implemented

Overview · Review Queue · Patients (list) · Patient Profile (overview/plan/sessions/analytics/notes/messages/documents/permissions) · Exposure Plan & Hierarchy · Create/Assign Exercise (5-step wizard) · Sessions (list) · **Detailed Session Review** (aligned SUDS + heart-rate + HRV + events + phases timeline) · **Three-Layer Review** · Compare Sessions · Analytics (patient-scoped, descriptive) · Messages & Notes (3-column) · Resources Library (with file import + assign) · Report Builder (live preview + PDF export) · Team & Access · Settings & Privacy (incl. prototype mode + accessibility) · Notifications · Global search (Ctrl+K) · Authentication (sign-in, organisation, two-factor).

Every screen has loading, empty and error states.

---

## Role-based access

Roles: `lead_clinician`, `therapist`, `supervisor`, `clinical_reviewer`, `research_reviewer`, `administrator`, `read_only`. Permissions (`view_patients`, `assign_exercises`, `review_sessions`, `view_physiological_data`, `add_notes`, `message_patients`, `export_reports`, `manage_resources`, `manage_team`, `change_settings`) are defined in `src/shared/domain/permissions.ts` and enforced **in the main-process IPC handlers** as well as reflected in the UI.

---

## Simulated-data labelling

Prototype mode (Settings) is on by default. Simulated physiological data is labelled visibly — a **Prototype / Simulated Data** badge on session review and three-layer review, a **Prototype environment** badge in the top bar, and a **Contains Prototype / Simulated Data** marker on report previews and exports. Data-source labels distinguish real device / imported / patient self-report / clinician-entered / simulated.

---

## Accessibility

Keyboard navigation with a skip-to-content link and Ctrl+K search; visible focus rings; logical headings; Radix dialogs with focus trapping and Escape-to-close; sortable tables announce sort state (`aria-sort`) and support keyboard row activation; every chart ships a **text summary** so information is not colour- or hover-only; status uses text + icon in addition to tone; settings offer interface density, text scaling, reduced motion and high-contrast.

---

## Privacy & known limitations

- Designed with privacy-conscious access and data-handling patterns suitable for further organisational and regulatory review. **No** HIPAA/GDPR/medical-device/regulatory claims are made — none have been established for this prototype.
- Authentication, two-factor and "sync" are **mocked and local**. There is no real backend, network sync or identity provider.
- The renderer bundle is large (charts + UI libraries); acceptable for a desktop app, could be code-split later.
- Icons are generated placeholders — replace `resources/icons/icon.ico` and `icon.png` with real brand artwork before release.
- Physiological values are simulated; HRV is illustrative.

---

## Future integration points

- **Backend API.** `QTHERA_SYNC_API_BASE_URL` (`.env`) marks where a remote API would live. The storage-agnostic repository interfaces and `syncStatus` fields (`local_only`/`pending`/`syncing`/`synced`/`failed`/`conflict`) are where a real pull/push/conflict sync service plugs in.
- **Identity provider.** `src/main/services/auth-service.ts` and `QTHERA_IDP_ISSUER_URL` mark where OIDC/SAML sign-in and real 2FA replace the mock.
- **Patient mobile app.** Sessions, reflections, SUDS, events and consent flow from the existing patient product; the shared domain models in `src/shared/domain/` are the contract to align on. Clinician-assigned exercises and messages flow back to the patient app.
- **Wearable integration.** `PhysiologicalSample` + `dataSource`/`signalQuality`/`isSimulated` fields and the wearable status model are where real Q-Thera Band device data replaces the simulated series.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `npm.ps1 cannot be loaded … scripts is disabled` | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, or use `npm.cmd` |
| Electron binary missing after install | `node node_modules/electron/install.js`; if the cached zip is corrupt, delete `%LOCALAPPDATA%\electron\Cache` and retry |
| Blank Electron window | ensure `npm run build` succeeded and `out/renderer/index.html` exists; check the main-process console |
| Vite dev server not found | run `npm install`, then `npm run dev` (electron-vite manages the dev server) |
| better-sqlite3 / native ABI errors | not applicable — this app uses sql.js (WASM), no native modules |
| Port already in use (dev) | stop the other process or change the port in `electron.vite.config.ts` |
| Windows packaging fails extracting `winCodeSign` symlinks | a Windows symlink-privilege issue with electron-builder's cache. Enable Developer Mode, run the terminal as Administrator once, **or** pre-extract `winCodeSign-*.7z` into `%LOCALAPPDATA%\electron-builder\Cache\winCodeSign\winCodeSign-2.6.0` excluding the `darwin` folder (it holds macOS `.dylib` symlinks, unneeded on Windows) |
| Database migration failure | `npm run db:reset` to drop and recreate; the DB lives in Electron `userData` (`qthera-clinician.sqlite`) |
