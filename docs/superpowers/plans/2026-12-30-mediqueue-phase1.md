# MediQueue Phase 1 (Foundation: Days 1–5) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to execute this plan step-by-step in the **Step A to Step H mentoring format** from `docs/MEDIQUEUE_SPEC.md`, pausing to verify each Day before advancing. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and verify Phase 1 (Foundation: Days 1 to 5) of MediQueue inside `medical/`—establishing the Vite React JavaScript + Tailwind CSS v4 project, exact design tokens, reusable `common/` UI components, responsive public Landing Page, `react-router-dom` Demo Login + `RoleRoute` + dark-navy sidebar `AppShell`, and `storageService.js` + `seedData.js` + `AppContext.jsx` powering live counts on all four starter role dashboards.

**Architecture:** Layered Service-First Architecture where UI components (`src/components/`, `src/pages/`) read and dispatch actions through `src/context/AppContext.jsx`, which delegates all `mediqueue:v1:*` persistence to `src/services/storageService.js` seeded by `src/data/seedData.js`. `src/hooks/useLocalStorage.js` is isolated strictly to non-domain UI preferences (sidebar collapsed state).

**Tech Stack:** JavaScript (ES6+), React 18/19, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), React Router (`react-router-dom`), Lucide React (`lucide-react`), `date-fns`, browser `localStorage`.

**Spec:** [2026-12-30-mediqueue-phase1-design.md](file:///C:/Users/LENOVO/Desktop/Projetc/medical/docs/superpowers/specs/2026-12-30-mediqueue-phase1-design.md) and [MEDIQUEUE_SPEC.md](file:///C:/Users/LENOVO/Desktop/Projetc/medical/docs/MEDIQUEUE_SPEC.md)

---

## Global Constraints

- **JavaScript only:** Zero `.ts` or `.tsx` files and zero TypeScript dependencies.
- **Frontend-only:** No backend server, no database, and no fake HTTP endpoints.
- **Fictional demo data only:** Fictional names, `@demo.mediqueue.local` emails, `555-01xx` phone numbers; no real PII or AI diagnosis.
- **Safe root scaffolding:** Scaffold directly inside `C:\Users\LENOVO\Desktop\Projetc\medical` while keeping `docs/` and `.git/` completely intact.
- **Exact color tokens:** `#2563EB` (primary), `#14B8A6` (secondary), `#0EA5E9` (accent), `#F8FAFC` (background), `#FFFFFF` (surface), `#0F172A` (navy / primary text), `#64748B` (muted text), `#E2E8F0` (border), `#22C55E` (success), `#F59E0B` (warning), `#EF4444` (error), `#3B82F6` (info).
- **Clear demo disclaimer:** Explicitly state in `LandingPage`, `DemoLoginPage`, and `AppShell` that demo login and LocalStorage persistence are **Demo only — not real authentication**.
- **Consistent JSON persistence:** All `mediqueue:v1:*` keys—including `mediqueue:v1:current_user_id`—must be written with `JSON.stringify` and read with `JSON.parse`.
- **Mentoring format:** Deliver each Day using the **Step A to Step H** format from `docs/MEDIQUEUE_SPEC.md` and verify before starting the next Day.

## Review Focus

1. **Corrupted LocalStorage JSON:** Invalid JSON or wrong value type in a `mediqueue:v1:*` key (e.g., `mediqueue:v1:appointments` set to `"{bad"`) must recover cleanly to seed data for that key and surface a non-crashing `storageWarning` instead of throwing an unhandled error.
2. **Plain-string vs JSON encoding on `mediqueue:v1:current_user_id`:** Reading/writing `null` or a string user ID must use `JSON.stringify`/`JSON.parse` consistently so signing in, reloading, and signing out never trigger the corrupted-JSON fallback.
3. **LocalStorage quota / blocked-storage failure:** A `QuotaExceededError` or `SecurityError` during `setItem` must return `{ ok: false, error }` from `storageService.js` and render a dismissible error banner in `AppShell` without crashing the UI.
4. **Unauthorized role routes & accidental data reset:** Visiting `/patient`, `/doctor`, `/receptionist`, or `/admin` while signed out must redirect to `/login`; visiting another role's URL while signed in must redirect to `/${currentUser.role}`; clicking **Reset Demo Data** must require confirmation in the reusable `Modal` before resetting state.
5. **Unmatched doctor user on `DoctorDashboard`:** Linking `User` to `Doctor` via `User.email === Doctor.email` must handle a missing doctor match gracefully with `EmptyState` rather than crashing on `undefined`.

---

## File Map (Phase 1 Scope)

| File | Responsibility | Day |
|---|---|---|
| `package.json`, `vite.config.js`, `index.html`, `src/index.css` | Vite React JS project, Tailwind CSS v4 `@tailwindcss/vite`, Google Fonts, `@theme` design tokens | Day 1 |
| `src/components/common/{Button,DashboardCard,StatusBadge,Modal,EmptyState,SearchBar,FormInput,index}.js(x)` | Reusable UI primitives with accessible semantics and exact spec props | Day 2 |
| `src/components/layout/{PublicNavbar,Footer}.jsx`, `src/pages/public/LandingPage.jsx` | Public marketing/intro page with all 8 spec sections and `/login` CTAs | Day 3 |
| `src/hooks/useLocalStorage.js`, `src/components/layout/{RoleRoute,AppShell}.jsx`, `src/pages/public/{DemoLoginPage,NotFoundPage}.jsx`, `src/pages/{patient,doctor,receptionist,admin}/*Dashboard.jsx`, `src/App.jsx` | Client-side routing, demo role picker, `RoleRoute`, dark-navy sidebar `AppShell`, Reset `Modal`, and 4 starter dashboards | Day 4 |
| `src/data/seedData.js`, `src/services/storageService.js`, `src/context/AppContext.jsx` | Fictional 8-entity seed data, versioned LocalStorage service, full Context state & live dashboard counts | Day 5 |

---

### Task 1 (Day 1): Safe Vite React JS Scaffold, Tailwind CSS v4 & Design Tokens

**Files:**
- Create: `package.json`, `vite.config.js`, `index.html`, `src/main.jsx`, `src/App.jsx`, `src/index.css`, `.gitignore`
- Verify untouched: `docs/MEDIQUEUE_SPEC.md`, `.git/`

**Interfaces:**
- Produces: Tailwind CSS v4 `@theme` color tokens (`bg-primary`, `bg-secondary`, `bg-accent`, `bg-background`, `bg-surface`, `bg-navy`, `text-text-primary`, `text-text-muted`, `border-border`, `bg-success`, `bg-warning`, `bg-error`, `bg-info`), font classes (`font-display`, `font-sans`, `font-mono`), and radius tokens (`rounded-sm-token`, `rounded-control`, `rounded-card`, `rounded-section`).

- [ ] **Step 1: Verify Node.js, npm, and existing directory contents**
  Run: `node -v; npm -v; Get-ChildItem -Force C:\Users\LENOVO\Desktop\Projetc\medical`
  Expected: Node v18+ and npm v9+ printed; only `.git` and `docs` exist in `medical/`.

- [ ] **Step 2: Scaffold Vite React (JavaScript) safely inside `medical/`**
  Run Vite create in a way that preserves `docs/` and `.git/` (choosing `"Ignore files and continue"` or scaffolding into a temporary folder and copying files into `medical/` if non-interactive CLI refuses non-empty dir—verify `docs/MEDIQUEUE_SPEC.md` and `.git/` remain untouched!).
  Expected: `package.json` (no TypeScript packages), `vite.config.js`, `index.html`, `src/main.jsx`, `src/App.jsx`, `.gitignore` exist alongside `docs/` and `.git/`.

- [ ] **Step 3: Install Phase 1 runtime and Tailwind CSS v4 dependencies**
  Run: `npm install react-router-dom lucide-react date-fns; npm install -D tailwindcss @tailwindcss/vite`
  Expected: `package.json` lists `react-router-dom`, `lucide-react`, `date-fns` under `dependencies`, and `tailwindcss`, `@tailwindcss/vite` under `devDependencies` (zero `typescript` packages).

- [ ] **Step 4: Configure `vite.config.js` with `@tailwindcss/vite`**
  Register `tailwindcss()` from `@tailwindcss/vite` in `defineConfig({ plugins: [react(), tailwindcss()] })`.

- [ ] **Step 5: Load Google Fonts in `index.html` and define `@theme` design tokens in `src/index.css`**
  - Add Google Fonts links for `Manrope` (600, 700, 800), `Inter` (400, 500, 600, 700), and `JetBrains Mono` (400, 500, 600) in `index.html`, with `<title>MediQueue — Smart Clinic Appointment & Queue Management</title>`.
  - Add `@import "tailwindcss";` and `@theme { ... }` in `src/index.css` with all 13 exact hex colors, font families (`--font-display`, `--font-sans`, `--font-mono`), and radii (`--radius-control: 10px`, `--radius-card: 14px`, `--radius-section: 20px`), plus base body styling (`background-color: var(--color-background); color: var(--color-text-primary); font-family: var(--font-sans);`).

- [ ] **Step 6: Add temporary Day 1 token smoke view in `src/App.jsx` and verify build & dev server**
  Run: `npm run build` and start `npm run dev` briefly to verify HTTP 200 and clean Vite bundle.
  Expected: `dist/` builds cleanly with exit code 0 and zero CSS/JS errors.

- [ ] **Step 7: Commit Day 1 foundation**
  Run: `git add package.json package-lock.json vite.config.js index.html .gitignore public src; git commit -m "chore(day-1): scaffold Vite React JS app with Tailwind v4 tokens"`

---

### Task 2 (Day 2): Reusable Common UI Components (`src/components/common/`)

**Files:**
- Create: `src/components/common/Button.jsx`
- Create: `src/components/common/DashboardCard.jsx`
- Create: `src/components/common/StatusBadge.jsx`
- Create: `src/components/common/Modal.jsx`
- Create: `src/components/common/EmptyState.jsx`
- Create: `src/components/common/SearchBar.jsx`
- Create: `src/components/common/FormInput.jsx`
- Create: `src/components/common/index.js`

**Interfaces:**
- Produces:
  - `Button({ children, variant = 'primary', size = 'md', disabled = false, loading = false, type = 'button', onClick, className = '' })`
  - `DashboardCard({ title, value, icon: Icon, trend, description, color = 'primary' })`
  - `StatusBadge({ status, size = 'md' })`
  - `Modal({ isOpen, onClose, title, children, footer })`
  - `EmptyState({ title, description, icon: Icon, actionLabel, onAction })`
  - `SearchBar({ value, onChange, placeholder = 'Search...' })`
  - `FormInput({ label, type = 'text', value, onChange, error, required = false, placeholder = '', id })`

- [ ] **Step 1: Implement `Button.jsx` and `FormInput.jsx`**
  - `Button` maps `variant` (`primary`, `secondary`, `outline`, `danger`, `ghost`) and `size` (`sm`, `md`, `lg`) via lookup objects, uses `10px` radius, visible focus ring, disables interaction when `disabled || loading`, and displays a `lucide-react` `Loader2` spinner when `loading` is true.
  - `FormInput` generates a deterministic fallback `id` via `useId()`, renders `<label htmlFor={inputId}>` with required asterisk, renders `<input>` with `10px` radius and error border (`#EF4444`) when `error` is truthy, and renders an accessible error message (`aria-invalid`, `aria-describedby`).

- [ ] **Step 2: Implement `DashboardCard.jsx`, `StatusBadge.jsx`, and `EmptyState.jsx`**
  - `DashboardCard` renders a `#FFFFFF` surface card (`14px` radius, `#E2E8F0` border, subtle shadow) with colored icon badge (`primary|secondary|success|warning|error|info`), numeric `value`, optional `trend` pill, and `description`.
  - `StatusBadge` maps `BOOKED`, `WAITING`, `CALLED`, `IN_CONSULTATION`, `COMPLETED`, `CANCELLED`, `ACTIVE`, `INACTIVE` via a single `STATUS_CONFIG` map to label + Tailwind classes, with a neutral muted fallback for any unexpected status string.
  - `EmptyState` renders centered icon, `title`, `description`, and optional `Button` (`actionLabel` + `onAction`).

- [ ] **Step 3: Implement `Modal.jsx`, `SearchBar.jsx`, and barrel `index.js`**
  - `Modal` returns `null` when `!isOpen`, attaches a `keydown` listener for `Escape` (cleaned up on unmount/close), closes on backdrop click, prevents click propagation inside the dialog panel, and sets `role="dialog"`, `aria-modal="true"`, and `aria-labelledby`.
  - `SearchBar` renders a `Search` icon, controlled input, and clear (`X`) button when `value` is non-empty.
  - `index.js` re-exports all 7 components.

- [ ] **Step 4: Add a temporary Day 2 component showcase in `src/App.jsx` and verify build**
  Verify all 7 components render cleanly, `Modal` opens/closes via button + Escape, `Button` loading disables click, and `StatusBadge` renders all 6 appointment statuses + an unknown fallback without error.
  Run: `npm run build`
  Expected: Exit code 0, zero console errors in browser preview.

- [ ] **Step 5: Commit Day 2 components**
  Run: `git add src/components/common src/App.jsx; git commit -m "feat(day-2): build reusable common UI component library"`

---

### Task 3 (Day 3): Public Landing Page, Header & Footer

**Files:**
- Create: `src/components/layout/PublicNavbar.jsx`
- Create: `src/components/layout/Footer.jsx`
- Create: `src/pages/public/LandingPage.jsx`
- Modify: `src/App.jsx` (render `LandingPage` cleanly on Day 3 before Day 4 wires Router)

**Interfaces:**
- Consumes: `Button` from `src/components/common`
- Produces:
  - `PublicNavbar()` — sticky white top bar with MediQueue mark, section anchor links (`#services`, `#how-it-works`, `#why-mediqueue`), `"Find Doctors"` & `"Demo Login"` navigation actions, and responsive mobile menu toggle.
  - `Footer()` — clinic overview, quick links, fictional clinic info (`hello@demo.mediqueue.local`), and explicit fictional-data demo disclaimer.
  - `LandingPage()` — all 8 Module 1 sections with Hero copy `"Your Health, Our Priority"`, supporting text `"Book appointments, find trusted doctors and manage your clinic visits with ease."`, primary CTA `"Book Appointment"`, secondary CTA `"Find Doctors"`, and a clear Phase 1 demo note explaining both CTAs lead to the Demo Role Selector (`/login`).

- [ ] **Step 1: Implement `PublicNavbar.jsx` and `Footer.jsx`**
  Keep nav links responsive: horizontal row on `md+` (`>=768px`) and collapsible mobile panel below `md`. Use safe `<a href="/login">` (Day 3) updated to `<Link to="/login">` (Day 4 when `BrowserRouter` is added) — or wire `HashRouter`/`BrowserRouter` cleanly on Day 4; even better, accept optional `onNavigateLogin` or check Day 4 upgrade cleanly. (Note: Day 3 can use `<a href="#...">` for section anchors and `<a href="/login">` or button handler until Day 4 replaces with `<Link>`.)

- [ ] **Step 2: Implement `LandingPage.jsx`**
  Include:
  1. `PublicNavbar`
  2. Hero section (`"Your Health, Our Priority"`, `"Book Appointment"` + `"Find Doctors"` CTAs, Phase 1 demo note, and clean clinic queue preview visual card)
  3. Healthcare introduction section (problem solved vs manual clinic registers)
  4. Doctor preview teaser section (3–4 fictional sample doctors across Cardiology, Pediatrics, Dermatology, General Medicine, with `"Select Patient Demo to Browse"` link)
  5. Healthcare services section (Appointments, Live Queue Tokens, Doctor Scheduling, Clinic Operations)
  6. How MediQueue works (3–4 numbered steps from booking to token call)
  7. Why choose MediQueue (4 benefit cards)
  8. `Footer`

- [ ] **Step 3: Wire `LandingPage` into `src/App.jsx` and verify desktop + mobile responsiveness**
  Run: `npm run build`
  Expected: Exit code 0; verify layout at desktop (`>=1024px`) and mobile (`375px`) width with zero horizontal scrollbar.

- [ ] **Step 4: Commit Day 3 landing page**
  Run: `git add src/components/layout/PublicNavbar.jsx src/components/layout/Footer.jsx src/pages/public/LandingPage.jsx src/App.jsx; git commit -m "feat(day-3): build responsive MediQueue landing page, navbar, and footer"`

---

### Task 4 (Day 4): React Router, Demo Login, `RoleRoute`, `AppShell` & Starter Dashboards

**Files:**
- Create: `src/hooks/useLocalStorage.js`
- Create: `src/context/AppContext.jsx` (Day 4 baseline: in-memory demo role users + `loginAsRole`, `logout`, `resetDemoData` stub ready for Day 5 LocalStorage upgrade)
- Create: `src/components/layout/RoleRoute.jsx`
- Create: `src/components/layout/AppShell.jsx`
- Create: `src/pages/public/DemoLoginPage.jsx`
- Create: `src/pages/public/NotFoundPage.jsx`
- Create: `src/pages/patient/PatientDashboard.jsx`
- Create: `src/pages/doctor/DoctorDashboard.jsx`
- Create: `src/pages/receptionist/ReceptionistDashboard.jsx`
- Create: `src/pages/admin/AdminDashboard.jsx`
- Modify: `src/components/layout/PublicNavbar.jsx`, `src/pages/public/LandingPage.jsx`, `src/App.jsx`

**Interfaces:**
- Consumes: `Button`, `DashboardCard`, `Modal`, `StatusBadge`, `EmptyState` from `src/components/common`
- Produces:
  - `useLocalStorage(key, initialValue)` in `src/hooks/useLocalStorage.js` (strictly for UI preferences like `mediqueue:ui:sidebar_collapsed`, never domain `mediqueue:v1:*` keys)
  - `useApp()` hook and `AppProvider` in `src/context/AppContext.jsx`
  - `RoleRoute({ allowedRoles, children })`
  - `AppShell({ title, children })` with dark-navy (`#0F172A`) collapsible sidebar, mobile drawer, white top bar, `"Demo Mode — Not Real Auth"` badge, **Reset Demo Data** `Modal`, and **Switch Role / Sign Out** button.

- [ ] **Step 1: Implement `src/hooks/useLocalStorage.js` and Day 4 `src/context/AppContext.jsx`**
  - `useLocalStorage` wraps `window.localStorage` in `try/catch` for UI preference keys only, with JSDoc stating domain data must use `storageService.js`.
  - Day 4 `AppContext` provides the 4 fictional demo role users (`patient`, `doctor`, `receptionist`, `admin`) and state `currentUser`, `loginAsRole(role)`, `logout()`, and `resetDemoData()` (placeholder message until Day 5 connects `storageService.js`), plus empty/zero arrays so starter dashboards render cleanly on Day 4.

- [ ] **Step 2: Implement `RoleRoute.jsx` and `AppShell.jsx`**
  - `RoleRoute`: if `!currentUser`, `<Navigate to="/login" replace state={{ from: location }} />`; if `!allowedRoles.includes(currentUser.role)`, `<Navigate to={`/${currentUser.role}`} replace />`; otherwise renders `children`.
  - `AppShell`: desktop collapsible dark-navy `#0F172A` sidebar (using `useLocalStorage('mediqueue:ui:sidebar_collapsed', false)`), mobile slide-over drawer (`<1024px`), role-specific nav items (current dashboard active in `#2563EB`, upcoming Phase 2 routes shown cleanly with `"Phase 2"` pill and disabled state), white `#FFFFFF` top bar with `"Demo Mode — Not Real Auth"` badge, active demo user pill, **Reset Demo Data** button opening `Modal` confirmation, and **Switch Role** (`logout` + navigate `/login`).

- [ ] **Step 3: Implement `DemoLoginPage.jsx`, `NotFoundPage.jsx`, and the 4 starter role dashboards**
  - `DemoLoginPage`: prominent `"Demo Only — Fictional clinic data stored in your browser. Not real authentication."` banner, 4 role cards (`Patient`, `Doctor`, `Receptionist`, `Admin`) with fictional persona preview and one-click `"Enter as <Role>"` button navigating to `/${role}`.
  - Starter dashboards (`PatientDashboard`, `DoctorDashboard`, `ReceptionistDashboard`, `AdminDashboard`): each uses `DashboardCard` grids and a clear Phase 1 status/preview panel ready for Day 5 live data.
  - `NotFoundPage`: clean 404 screen with links to `/` and `/login`.

- [ ] **Step 4: Wire `BrowserRouter` in `src/App.jsx` and update `PublicNavbar`/`LandingPage` CTAs to React Router `<Link>`**
  Routes: `/`, `/login`, `/patient`, `/doctor`, `/receptionist`, `/admin`, `*`.

- [ ] **Step 5: Verify routing, role redirects, Reset modal, and build**
  Run: `npm run build`
  Browser verification:
  - Visiting `/admin` while signed out redirects to `/login`.
  - Logging in as Patient navigates to `/patient`; manually navigating to `/doctor` redirects back to `/patient`.
  - Clicking **Reset Demo Data** opens the confirmation `Modal` and closes cleanly on Cancel or Escape.

- [ ] **Step 6: Commit Day 4 routing and dashboards**
  Run: `git add src; git commit -m "feat(day-4): add React Router, demo role login, RoleRoute, AppShell, and starter dashboards"`

---

### Task 5 (Day 5): `seedData.js`, `storageService.js`, Persistent `AppContext` & Live Seeded Counts

**Files:**
- Create: `src/data/seedData.js`
- Create: `src/services/storageService.js`
- Modify: `src/context/AppContext.jsx`
- Modify: `src/components/layout/AppShell.jsx` (surface `storageError` / `storageWarning` banner + reset feedback)
- Modify: `src/pages/patient/PatientDashboard.jsx`
- Modify: `src/pages/doctor/DoctorDashboard.jsx`
- Modify: `src/pages/receptionist/ReceptionistDashboard.jsx`
- Modify: `src/pages/admin/AdminDashboard.jsx`

**Interfaces:**
- Consumes: `format`, `addDays`, `subDays` from `date-fns`
- Produces:
  - `SCHEMA_VERSION = "1"`, `createSeedData()` in `src/data/seedData.js`
  - `STORAGE_KEYS`, `initializeStorage()`, `getAllData()`, `getCurrentUserId()`, `setCurrentUserId(userId)`, `saveEntityCollection(key, items)`, `resetDemoData()` in `src/services/storageService.js`
  - Full `AppContext` value: `{ currentUser, users, patients, doctors, departments, schedules, appointments, queueTokens, notifications, storageError, storageWarning, resetMessage, loginAsRole, logout, resetDemoData, clearNotice }`

- [ ] **Step 1: Implement `src/data/seedData.js`**
  - Export `SCHEMA_VERSION = "1"` and `createSeedData()`.
  - Generate all 8 fictional entities (`users`, `patients`, `doctors`, `departments`, `schedules`, `appointments`, `queueTokens`, `notifications`) using relative dates via `date-fns` (`today`, `tomorrow`, `yesterday`) so `"Today's appointments"` and active queue tokens are always populated when seeded.
  - Ensure `users` contains the 4 primary demo login accounts (`user-patient-1`, `user-doctor-1`, `user-receptionist-1`, `user-admin-1`), `patients` includes a record with `userId: 'user-patient-1'`, and `doctors` includes `doc-1` with the **exact same `email`** as `user-doctor-1` (`aarav.mehta@demo.mediqueue.local`).
  - Include appointments spanning all 6 statuses (`BOOKED`, `WAITING`, `CALLED`, `IN_CONSULTATION`, `COMPLETED`, `CANCELLED`) and matching `queueTokens`.

- [ ] **Step 2: Implement `src/services/storageService.js`**
  - Define `STORAGE_KEYS` with `mediqueue:v1:*` prefix (`SCHEMA_VERSION`, `CURRENT_USER_ID`, `USERS`, `PATIENTS`, `DOCTORS`, `DEPARTMENTS`, `SCHEDULES`, `APPOINTMENTS`, `QUEUE_TOKENS`, `NOTIFICATIONS`).
  - Implement `safeParse(rawValue, fallback, validator)` and `safeSetItem(key, value)` (using `JSON.stringify` for ALL keys including `CURRENT_USER_ID` so `null` becomes `"null"` and `"user-patient-1"` becomes `"\"user-patient-1\""`).
  - Implement `initializeStorage()`:
    - Checks `mediqueue:v1:schema_version`; if absent or mismatched, seeds missing/migrated keys cleanly.
    - For each entity collection key: if `localStorage.getItem(key) === null`, writes seed array; if present, parses & validates (`Array.isArray`); if corrupted JSON or non-array, logs `console.warn`, restores only that key from `createSeedData()`, and records a warning message. Never overwrites existing valid data.
    - For `CURRENT_USER_ID`: if `null` key (absent), writes `JSON.stringify(null)`; if corrupted, resets to `JSON.stringify(null)` with warning.
  - Implement `resetDemoData()`: writes fresh `createSeedData()` collections to all entity keys, preserves `current_user_id` if that ID still exists in the fresh `users` seed (else sets `JSON.stringify(null)`), and returns `{ data, error }`.
  - Wrap all `localStorage` calls in `try/catch` to handle `QuotaExceededError` / `SecurityError` gracefully, returning `{ ok: false, error }` without throwing.

- [ ] **Step 3: Upgrade `src/context/AppContext.jsx` and `src/components/layout/AppShell.jsx`**
  - On mount (or lazy init), call `initializeStorage()` and load all 8 collections + `currentUserId` into state.
  - `loginAsRole(role)` finds active demo user for `role`, persists `setCurrentUserId(user.id)` (storing any quota error in `storageError`), and updates `currentUser`.
  - `logout()` calls `setCurrentUserId(null)` and clears `currentUser`.
  - `resetDemoData()` calls `storageService.resetDemoData()`, refreshes all state slices, and sets `resetMessage`.
  - `AppShell` displays dismissible warning/error/reset banners when `storageWarning`, `storageError`, or `resetMessage` is present, and disables confirming reset only briefly if needed while keeping Modal confirmation clear.

- [ ] **Step 4: Wire all 4 starter dashboards to live seeded data**
  - `PatientDashboard`: resolves `patient = patients.find(p => p.userId === currentUser.id)`, computes Total, Upcoming (`BOOKED`/`WAITING`/`CALLED`), Completed, Cancelled appointments + next upcoming appointment card (with `EmptyState` if none).
  - `DoctorDashboard`: resolves `doctor = doctors.find(d => d.email === currentUser.email)`, guards missing doctor with `EmptyState`, computes Today's appointments (`date === today`), Total unique patients (`new Set(...)`), Completed, Pending (`BOOKED`/`WAITING`/`CALLED`/`IN_CONSULTATION`).
  - `ReceptionistDashboard`: computes clinic-wide Today's appointments, Checked-in (`WAITING`/`CALLED`/`IN_CONSULTATION`), Waiting (`WAITING`), and Currently Serving Token (`queueTokens` matching `IN_CONSULTATION` or `CALLED`).
  - `AdminDashboard`: computes Total patients, Total doctors (`doctors.length`), Active doctors (`available === true`), Total appointments, plus a clean Departments overview list (`departments`).

- [ ] **Step 5: Verify Review Focus edge cases, persistence, and production build**
  Run `npm run build` (must exit 0).
  Run a Node verification script against `storageService.js` (mocking `window.localStorage` in Node ESM) AND browser DevTools checks to verify all 5 Review Focus scenarios:
  1. Reload after modifying a seeded array in LocalStorage preserves the modification (non-destructive init).
  2. Corrupting `mediqueue:v1:appointments` to `"{bad-json"` recovers cleanly on reload with `storageWarning` shown and zero crash.
  3. Signing in/out and reloading reads/writes `mediqueue:v1:current_user_id` via JSON without triggering corruption warnings.
  4. Simulating `QuotaExceededError` in `setItem` returns `{ ok: false, error }` and displays the error banner rather than crashing.
  5. Confirming **Reset Demo Data** in the `Modal` restores all seeded counts to initial values.

- [ ] **Step 6: Commit Day 5 persistence layer**
  Run: `git add src; git commit -m "feat(day-5): add seedData, storageService, and persistent AppContext"`

---

## Self-Review Checklist (Executed Before Handoff)

- **Spec coverage:** Every Day 1–5 requirement in `docs/MEDIQUEUE_SPEC.md` and `2026-12-30-mediqueue-phase1-design.md` (safe scaffold, Tailwind v4 tokens, 7 common components, Landing Page, Router + Demo Login + `RoleRoute` + `AppShell` + Modal-confirmed Reset, `seedData` + `storageService` + `AppContext` + 4 live starter dashboards) maps to Tasks 1–5.
- **Step scan:** Every step specifies exact file paths, exact signatures/keys, and exact verification commands.
- **Type/signature consistency:** `User.email === Doctor.email`, `Patient.userId === User.id`, `mediqueue:v1:current_user_id` JSON encoding, and `AppContext` field names match across Tasks 4 and 5.
- **Review Focus coverage:** All 5 failure modes are explicitly verified in Tasks 2, 4, and 5.
