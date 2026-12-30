# MediQueue Phase 1 (Foundation: Days 1–5) Design Document

**Date:** 2026-12-30  
**Scope:** Phase 1 — Foundation (Days 1 to 5 of the 20-day roadmap in `docs/MEDIQUEUE_SPEC.md`)  
**Workspace Root:** `C:\Users\LENOVO\Desktop\Projetc\medical`  
**Status:** Approved (with user implementation notes incorporated)

---

## 1. Executive Summary & Intent

MediQueue is a frontend-first, fictional-data clinic appointment and patient queue management web application built to replace manual clinic registers with role-tailored digital workflows for **Patients**, **Doctors**, **Receptionists**, and **Clinic Administrators**.

Phase 1 establishes the complete technical foundation over Days 1–5 in a beginner-friendly, Step A–H mentored cadence:
- **Day 1:** Environment verification, safe Vite (JavaScript) + React setup inside `medical/` ("Ignore files and continue" so `docs/` and `.git/` remain intact), dependencies, and Tailwind CSS v4 (`@tailwindcss/vite`) configuration.
- **Day 2:** Folder structure, CSS `@theme` design tokens, typography, and reusable `common/` UI components.
- **Day 3:** Responsive public Landing Page (`"Your Health, Our Priority"`) with header and footer.
- **Day 4:** Client-side routing (`react-router-dom`), Demo Login role selector, `RoleRoute` guards, and the dark-navy sidebar `AppShell` with four starter role dashboards.
- **Day 5:** Versioned LocalStorage persistence (`storageService.js`), fictional seed data (`seedData.js`), `AppContext.jsx`, live dashboard counts, and Modal-confirmed Reset Demo Data.

### Goals
- Enforce a clean service boundary so UI components and React Context never access `window.localStorage` directly for domain data.
- Ship working, responsive navigation across the public landing page, demo role selection, and all four starter role dashboards with live seeded counts.
- Apply exact design tokens, spacing, radii, and typography from `docs/MEDIQUEUE_SPEC.md`.
- Clearly communicate everywhere relevant that demo role selection and browser persistence are **for demonstration only (not real authentication)**.

### Non-Goals (Deferred to Phases 2 & 3)
- Full Doctor Directory search/filters, Appointment booking/rescheduling/cancellation flows, Doctor consultation workflows, Receptionist walk-in registration & queue token generation, and Admin Recharts analytics (Phase 2: Days 6–17).
- Production deployment, full E2E QA suite, and accessibility polish pass (Phase 3: Days 18–20).

### Anti-Goals & Non-Negotiable Constraints
- **JavaScript only:** Zero TypeScript files (`.ts`/`.tsx`) or TypeScript packages.
- **Frontend-only:** No backend server, no database, no fake REST HTTP endpoints.
- **Fictional data only:** No real patient names, phone numbers, emails, or clinical records; no AI diagnosis features.
- **Single repository root:** Scaffold directly inside `medical/` alongside `docs/`.

---

## 2. Approaches Considered

| Approach | Summary | Tradeoffs | Decision |
|---|---|---|---|
| **1. Layered Service-First Architecture** | Separate `data/seedData.js`, `services/storageService.js`, `context/AppContext.jsx`, `components/`, and `pages/`. Build only Phase 1-used `common/` components now; plug Phase 2 domain services in alongside `storageService.js`. | Slightly more files on Day 5; `DoctorCard` and `AppointmentTable` wait until Phase 2. Cleanly teaches separation of concerns and keeps future Supabase migration seamless. | **Chosen** |
| **2. Full Section-10 Upfront Scaffold** | Build all 9 Section-9 components and all 4 domain service files during Days 2–5. | Leaves unused components and stub methods sitting idle in Phase 1 before any Phase 2 screens consume them. | Rejected |
| **3. Context-Direct Persistence** | Put `localStorage` reads, writes, and seeding directly inside `AppContext.jsx`. | Fewer files on Day 5, but couples React UI state directly to browser storage and forces a refactor in Phase 2/cloud migration. | Rejected |

---

## 3. Architecture & Folder Structure

### Data & Dependency Flow

```text
Pages / Layout / Common UI
          │  (reads state & dispatches actions)
          ▼
   context/AppContext.jsx
          │  (calls domain-free storage API)
          ▼
  services/storageService.js  ◄──── data/seedData.js (initial fictional dataset)
          │  (JSON parse/stringify, schema check, quota handling)
          ▼
   window.localStorage (mediqueue:v1:*)

Note: hooks/useLocalStorage.js (if used) is strictly for non-domain UI preferences
      (e.g. mediqueue:ui:sidebar_collapsed) and NEVER reads/writes mediqueue:v1:*.
```

### Phase 1 Folder Structure (Inside `medical/`)

```text
medical/
├── docs/
│   ├── MEDIQUEUE_SPEC.md
│   └── superpowers/
│       └── specs/
│           └── 2026-12-30-mediqueue-phase1-design.md
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── common/
│   │   │   ├── Button.jsx
│   │   │   ├── DashboardCard.jsx
│   │   │   ├── EmptyState.jsx
│   │   │   ├── FormInput.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── SearchBar.jsx
│   │   │   └── StatusBadge.jsx
│   │   └── layout/
│   │       ├── AppShell.jsx
│   │       ├── Footer.jsx
│   │       ├── PublicNavbar.jsx
│   │       └── RoleRoute.jsx
│   ├── context/
│   │   └── AppContext.jsx
│   ├── data/
│   │   └── seedData.js
│   ├── hooks/
│   │   └── useLocalStorage.js
│   ├── pages/
│   │   ├── public/
│   │   │   ├── DemoLoginPage.jsx
│   │   │   ├── LandingPage.jsx
│   │   │   └── NotFoundPage.jsx
│   │   ├── patient/
│   │   │   └── PatientDashboard.jsx
│   │   ├── doctor/
│   │   │   └── DoctorDashboard.jsx
│   │   ├── receptionist/
│   │   │   └── ReceptionistDashboard.jsx
│   │   └── admin/
│   │       └── AdminDashboard.jsx
│   ├── services/
│   │   └── storageService.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
└── vite.config.js
```

### How Phase 2 & Phase 3 Plug In Later (Without Refactoring Phase 1)
- **Domain Services (`src/services/`):** Phase 2 adds `patientService.js`, `doctorService.js`, `appointmentService.js`, and `queueService.js` on top of `storageService.js` (later swappable for Supabase queries in cloud migration).
- **Domain Components (`src/components/`):** Phase 2 adds `doctors/DoctorCard.jsx`, `appointments/AppointmentTable.jsx`, `dashboard/`, and `queue/` using the `common/` primitives already built in Phase 1.
- **Utilities (`src/utils/`):** Phase 2 adds `validation.js`, `appointmentRules.js`, and `dateHelpers.js`.
- **Analytics (`recharts`):** Phase 2 installs `recharts` when building Admin & Doctor charts (Days 11–17).
- **New Role Routes:** Phase 2 adds sub-routes inside `App.jsx` (e.g., `/patient/doctors`, `/patient/appointments`, `/receptionist/queue`, `/admin/doctors`) wrapped in the same `RoleRoute` and `AppShell`.

---

## 4. Day 1 Package List & Build Configuration

### Packages to Install (JavaScript Only)
- **Runtime `dependencies`:**
  - `react` & `react-dom` (scaffolded by `npm create vite@latest . -- --template react`)
  - `react-router-dom` (client-side routing & route guards)
  - `lucide-react` (healthcare & dashboard UI icons)
  - `date-fns` (date formatting for relative seed dates and Phase 1 display)
- **Development `devDependencies`:**
  - `vite` & `@vitejs/plugin-react` (from Vite React JS template)
  - `tailwindcss` & `@tailwindcss/vite` (Tailwind CSS v4 Vite plugin — no `tailwind.config.js` or legacy `npx tailwindcss init`)
  - `eslint` and Vite template lint plugins (if included by the template, JS config only)

### Tailwind CSS v4 Setup
1. `vite.config.js` registers `tailwindcss()` from `@tailwindcss/vite` alongside `react()`.
2. `src/index.css` starts with `@import "tailwindcss";` followed by a `@theme` block defining all MediQueue color, font, and radius tokens.

---

## 5. Design System Tokens (`src/index.css` & `index.html`)

### Color Palette (Exact Hex Tokens from `docs/MEDIQUEUE_SPEC.md`)

| Token Name | Tailwind Utility Example | Hex Code | Usage |
|---|---|---|---|
| `--color-primary` | `bg-primary`, `text-primary` | `#2563EB` | Primary buttons, active nav item |
| `--color-secondary` | `bg-secondary`, `text-secondary` | `#14B8A6` | Healthcare accents, secondary badges |
| `--color-accent` | `bg-accent`, `text-accent` | `#0EA5E9` | Highlights, secondary actions |
| `--color-background` | `bg-background` | `#F8FAFC` | Main application & dashboard canvas |
| `--color-surface` | `bg-surface` | `#FFFFFF` | Cards, panels, top navigation bar |
| `--color-navy` | `bg-navy`, `text-navy` | `#0F172A` | Sidebar background, strong headings |
| `--color-text-primary` | `text-text-primary` | `#0F172A` | Primary body & heading text |
| `--color-text-muted` | `text-text-muted` | `#64748B` | Secondary descriptions & labels |
| `--color-border` | `border-border` | `#E2E8F0` | Card, table, and input borders |
| `--color-success` | `bg-success`, `text-success` | `#22C55E` | Completed & confirmed states |
| `--color-warning` | `bg-warning`, `text-warning` | `#F59E0B` | Waiting & pending states |
| `--color-error` | `bg-error`, `text-error` | `#EF4444` | Errors, cancellations, danger actions |
| `--color-info` | `bg-info`, `text-info` | `#3B82F6` | Informational states & called tokens |

### Typography, Spacing, Radii & Breakpoints
- **Fonts (`index.html` Google Fonts + `@theme`):**
  - `--font-display`: `'Manrope', 'Inter', system-ui, sans-serif` (headings)
  - `--font-sans`: `'Inter', system-ui, sans-serif` (body & UI)
  - `--font-mono`: `'JetBrains Mono', monospace` (queue tokens & IDs)
- **Hierarchy:** Main heading `32–40px`, Page heading `24–28px`, Section heading `18–22px`, Card heading `16–18px`, Body `14–16px`, Supporting `12–14px`.
- **Spacing scale:** `4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `40px`, `48px` (standard Tailwind spacing multiples).
- **Border radius tokens:**
  - `--radius-sm`: `8px` (small badges/chips)
  - `--radius-control`: `10px` (inputs and buttons)
  - `--radius-card`: `14px` (cards and modals)
  - `--radius-section`: `20px` (hero/large panels)
- **Shadows:** Soft subtle card shadows only (`0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)`).
- **Breakpoints:** Mobile `<640px`, Tablet `640px–1023px`, Desktop `>=1024px`.

---

## 6. Reusable UI Components & Layout Shells

### Common Components (`src/components/common/`, Day 2)
All components accept clear props matching Section 9 of `docs/MEDIQUEUE_SPEC.md`:
- **`Button`:** `children`, `variant` (`primary | secondary | outline | danger | ghost`), `size` (`sm | md | lg`), `disabled`, `loading`, `type` (default `"button"`), `onClick`, `className`. Shows accessible loading spinner and disables click when `loading` is true.
- **`DashboardCard`:** `title`, `value`, `icon`, `trend`, `description`, `color` (`primary | secondary | success | warning | error | info`).
- **`StatusBadge`:** `status` (`BOOKED`, `WAITING`, `CALLED`, `IN_CONSULTATION`, `COMPLETED`, `CANCELLED`, `ACTIVE`, `INACTIVE`), `size` (`sm | md`). Maps every status through a single lookup object to semantic colors.
- **`Modal`:** `isOpen`, `onClose`, `title`, `children`, `footer` (optional). Closes on Escape key or backdrop click, uses `role="dialog"` and `aria-modal="true"`.
- **`EmptyState`:** `title`, `description`, `icon`, `actionLabel`, `onAction`.
- **`SearchBar`:** `value`, `onChange`, `placeholder`.
- **`FormInput`:** `label`, `type`, `value`, `onChange`, `error`, `required`, `placeholder`, `id`.

*(Note: `DoctorCard` and `AppointmentTable` are domain-coupled components from Section 9 and will be created in Phase 2 when Doctor Directory and Appointment Management are built.)*

### Layout Components (`src/components/layout/`, Days 3–4)
- **`PublicNavbar`:** Brand mark (`MediQueue`), section links (`Services`, `How It Works`, `Why MediQueue`), `Find Doctors` (navigates to `/login` in Phase 1 with note/scroll), and `Demo Login` CTA button; responsive mobile menu toggle.
- **`Footer`:** MediQueue brand summary, quick navigation links, fictional clinic hours/contact (`demo.mediqueue.local`), and explicit demo-only disclaimer.
- **`AppShell`:**
  - **Sidebar (`#0F172A`):** MediQueue logo, active role summary, role-scoped nav links (Phase 1 marks future Phase 2 sub-pages as `"Coming in Phase 2"` or disabled badge so users can preview the planned navigation cleanly without broken 404 links), and a collapse/mobile slide-over drawer toggle (`<1024px`). Sidebar collapse preference uses `useLocalStorage('mediqueue:ui:sidebar_collapsed', false)`.
  - **Top Bar (`#FFFFFF`):** Mobile menu button, current page title, active demo user pill (`name` + `role`), a visible `"Demo Mode — Not Real Auth"` badge, a **Reset Demo Data** button (`outline`/`danger` trigger), and a **Switch Role / Sign Out** button.
  - **Reset Confirmation Flow:** Clicking **Reset Demo Data** opens the reusable `Modal` (`title="Reset Demo Data?"`) warning that any browser-saved changes will be replaced with the original fictional seed data, with `Cancel` and `Confirm Reset` (`Button variant="danger"`) buttons. On confirm, `AppContext.resetDemoData()` restores all `mediqueue:v1:*` keys and displays an inline confirmation banner.

---

## 7. Routing, Demo Login & `RoleRoute` Behavior (Day 4)

### Route Table (`src/App.jsx`)

| Path | Access | Component | Notes |
|---|---|---|---|
| `/` | Public | `LandingPage` | Hero (`"Your Health, Our Priority"`), Healthcare Intro, Doctor Preview teaser, Services, How It Works, Why MediQueue, Footer; Hero CTAs (`"Book Appointment"`, `"Find Doctors"`) route to `/login` with a clear Phase 1 demo note |
| `/login` | Public | `DemoLoginPage` | 4 clickable demo role cards (`Patient`, `Doctor`, `Receptionist`, `Admin`) + clear `"Demo only — not real auth"` banner |
| `/patient` | `RoleRoute(['patient'])` | `PatientDashboard` | Wrapped in `AppShell`; displays live seeded counts (total, upcoming, completed, cancelled) & next appointment preview |
| `/doctor` | `RoleRoute(['doctor'])` | `DoctorDashboard` | Wrapped in `AppShell`; matches logged-in `User.email === Doctor.email` and displays live seeded counts (today's appointments, total patients, completed, pending) |
| `/receptionist` | `RoleRoute(['receptionist'])` | `ReceptionistDashboard` | Wrapped in `AppShell`; displays clinic-wide today's appointments, checked-in/waiting tokens, currently serving token |
| `/admin` | `RoleRoute(['admin'])` | `AdminDashboard` | Wrapped in `AppShell`; displays total patients, total/active doctors, departments, and total appointments |
| `*` | Public | `NotFoundPage` | Clean recovery page linking back to `/` and `/login` |

### `RoleRoute` Behavior
1. Reads `currentUser` from `AppContext`.
2. If `currentUser` is `null` (not selected yet), redirects via `<Navigate to="/login" replace state={{ from: location }} />`.
3. If `currentUser.role` is not in `allowedRoles`, redirects via `<Navigate to={`/${currentUser.role}`} replace />` so a user logged in as one demo role cannot accidentally view another role's private dashboard URL.
4. On `DemoLoginPage`, if a user is already logged in, show a clear `"Currently viewing as <Name> (<Role>)"` notice allowing them to continue to their dashboard or switch to any of the 4 demo roles with one click.

---

## 8. Data Architecture, Models & `mediqueue:v1:*` LocalStorage Schema (Day 5)

### Entities & Relationships (All 8 Section-7 Models)
1. **User:** `{ id, name, email, role: 'patient'|'doctor'|'receptionist'|'admin', isActive, createdAt }`
2. **Patient:** `{ id, userId, name, age, phone, gender, createdAt }`
3. **Doctor:** `{ id, name, email, specialty, experience, consultationFee, available, departmentId, profileImage, createdAt }`
4. **Department:** `{ id, name, description, isActive }`
5. **DoctorSchedule:** `{ id, doctorId, date, startTime, endTime, slotDuration, availableSlots: string[] }`
6. **Appointment:** `{ id, patientId, doctorId, departmentId, date, time, status, tokenId: string | null, createdAt, updatedAt }`
   - Valid statuses: `BOOKED`, `WAITING`, `CALLED`, `IN_CONSULTATION`, `COMPLETED`, `CANCELLED`.
7. **QueueToken:** `{ id, appointmentId, doctorId, patientId, tokenNumber, queueDate, status, createdAt }`
8. **Notification:** `{ id, userId, title, message, type, isRead, createdAt }`

**Relationships:**
- `Department (1) ───< (N) Doctor` via `departmentId`
- `Doctor (1) ───< (N) DoctorSchedule` via `doctorId`
- `Patient (1) ───< (N) Appointment` via `patientId`
- `Doctor (1) ───< (N) Appointment` via `doctorId`
- `Appointment (1) ─── (0..1) QueueToken` via `tokenId` / `appointmentId` (token scoped to `doctorId` + `queueDate`)

### `mediqueue:v1:*` LocalStorage Keys

| Key | Value Shape | Purpose |
|---|---|---|
| `mediqueue:v1:schema_version` | `"1"` | Schema version string for future migrations |
| `mediqueue:v1:current_user_id` | `string \| null` | Active demo user ID (null until Demo Login selection) |
| `mediqueue:v1:users` | `User[]` | 4+ fictional demo accounts (1 per role, plus extra doctor/patient users if needed) |
| `mediqueue:v1:patients` | `Patient[]` | Fictional patients linked to `users` (plus walk-in demo records) |
| `mediqueue:v1:doctors` | `Doctor[]` | Fictional doctors across 5 departments (`Cardiology`, `Dermatology`, `Orthopedics`, `General Medicine`, `Pediatrics`) |
| `mediqueue:v1:departments` | `Department[]` | 5 clinic departments |
| `mediqueue:v1:schedules` | `DoctorSchedule[]` | Upcoming & today sample schedules using relative dates |
| `mediqueue:v1:appointments` | `Appointment[]` | Sample appointments across all statuses (`BOOKED`, `WAITING`, `CALLED`, `IN_CONSULTATION`, `COMPLETED`, `CANCELLED`) |
| `mediqueue:v1:queue_tokens` | `QueueToken[]` | Sample daily tokens linked to today's `WAITING`/`CALLED`/`IN_CONSULTATION` appointments |
| `mediqueue:v1:notifications` | `Notification[]` | Sample role notifications |

### `storageService.js` Guarantees
- **Single Source of Truth:** All reads, writes, initialization, and resets for `mediqueue:v1:*` go exclusively through `storageService.js`.
- **Consistent JSON Encoding:** Every key—including `mediqueue:v1:current_user_id` (`string | null`)—is serialized with `JSON.stringify` and parsed with `JSON.parse` so plain string IDs never trip the corrupted-JSON fallback.
- **Non-Destructive Initialization (`initializeStorage`):**
  - Checks `mediqueue:v1:schema_version` and each entity key individually.
  - Only writes seed data for keys that do not exist yet (or when `schema_version` does not match `"1"`). Existing valid user modifications in LocalStorage are never overwritten on page reload.
- **Corrupted JSON Fallback:**
  - Every read wraps `JSON.parse` in `try/catch`. If a key contains corrupted JSON or non-array data where an array is expected, `storageService` logs a warning, restores that key from `seedData`, and returns a warning status so `AppContext` can notify the user cleanly.
- **Quota & Storage Access Error Handling:**
  - Every `localStorage.setItem` is wrapped in `try/catch` (catching `QuotaExceededError` and `SecurityError` if browser storage is blocked). Writes return `{ ok: true }` or `{ ok: false, error: '...' }`. `AppContext` stores any `storageError` and renders a dismissible error banner rather than crashing the React tree.
- **Reset Behavior (`resetDemoData`):**
  - Re-writes all `mediqueue:v1:*` entity collections from `createSeedData()` (with fresh relative dates anchored to today via `date-fns`).
  - If `current_user_id` refers to a seeded demo user, keeps that user signed in so the user immediately observes the reset counts on their active dashboard; otherwise resets `current_user_id` to `null`.
- **`hooks/useLocalStorage.js` Separation:**
  - Provided as a reusable React hook for component-level UI preferences only (e.g., `mediqueue:ui:sidebar_collapsed`), with a JSDoc warning that domain entities must use `storageService.js` and `AppContext.jsx`.

---

## 9. Phase 1 Mentoring Delivery Plan (Days 1–5)

Each day will be delivered interactively using the spec's **Step A (What we are building)** through **Step H (Completion checklist)** mentoring format, verifying each step before moving to the next:
1. **Day 1:** Verify Node/npm, scaffold Vite (JavaScript) inside `medical/`, install `react-router-dom`, `lucide-react`, `date-fns`, `tailwindcss`, `@tailwindcss/vite`, configure `vite.config.js` & `index.css` tokens, verify dev server runs cleanly.
2. **Day 2:** Create Phase 1 folders, configure Google Fonts (`Manrope`, `Inter`, `JetBrains Mono`) and `@theme` tokens, build `common/` components (`Button`, `DashboardCard`, `StatusBadge`, `Modal`, `EmptyState`, `SearchBar`, `FormInput`).
3. **Day 3:** Build `PublicNavbar`, `Footer`, and responsive `LandingPage` with all spec sections and CTAs.
4. **Day 4:** Configure `react-router-dom`, `DemoLoginPage` (with clear demo-only notice), `RoleRoute`, `AppShell` (dark-navy sidebar, white top bar, mobile drawer, Reset Demo Data `Modal`), and 4 starter role dashboards.
5. **Day 5:** Implement `seedData.js`, `storageService.js`, `useLocalStorage.js`, and `AppContext.jsx`, wire all 4 starter dashboards to live seeded counts and Reset Demo Data, and run full Phase 1 browser + persistence verification.

---

## 10. Decisions Left to the Builder (Phase 1 Implementation Details)
- Exact fictional names, avatars/initials, and sample time slots inside `seedData.js` (strictly fictional, e.g., `Dr. Aarav Mehta`, `@demo.mediqueue.local`, `555-01xx` phones).
- Exact Tailwind utility classes for card spacing and responsive grid columns as long as they adhere to the Section 5 palette, spacing scale, radii, and breakpoints.
- Optional inclusion of a clean `ErrorBoundary` wrapper if helpful during Day 5 hardening.
