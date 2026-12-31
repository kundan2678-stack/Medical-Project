# MediQueue Phase 2B (Days 11–15) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to execute this plan task-by-task in the **Step A to Step H mentoring format** from `docs/MEDIQUEUE_SPEC.md`, pausing after completing tasks/verification for user browser review and `coderabbit review` before committing. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement Phase 2B (Days 11–15) of MediQueue inside `medical/`: Doctor Schedule/Availability management (`doctor.available` toggle + per-date `DoctorSchedule` editor with non-destructive conflict warnings), Doctor Queue & Consultation transitions, Receptionist Check-In (`BOOKED` → `WAITING` + daily unique `QueueToken` restricted to today), Fictional Walk-In Registration (`isWalkIn: true` + closed-day enforcement), Call Next (numeric token sequence ordering), and full `appointments` ↔ `queue_tokens` ↔ `patients` persistence with status-aware rollback.

**Architecture:** Pure queue rules and numeric token sorting live in `src/utils/queueRules.js`; walk-in/schedule validators live in `src/utils/validation.js`; `src/utils/appointmentRules.js` excludes `isWalkIn: true` records from scheduled `SlotPicker` grids; `src/services/doctorService.js`, `patientService.js`, and `queueService.js` persist through `src/services/storageService.js` (using `readEntityCollectionResult` on all rollback reads); `AppContext.jsx` refreshes state only on `{ ok: true }` (or syncs `partialWrite` state + warnings cleanly).

**Tech Stack:** JavaScript (ES6+), React 19, Vite, Tailwind CSS v4, `react-router-dom`, `lucide-react`, `date-fns`, browser `localStorage`, Node built-in `node:test`.

**Spec:** [2026-12-31-mediqueue-phase2b-design.md](../specs/2026-12-31-mediqueue-phase2b-design.md) and [MEDIQUEUE_SPEC.md](../../MEDIQUEUE_SPEC.md)

---

## Global Constraints

- **JavaScript only:** Zero `.ts` or `.tsx` files and zero TypeScript dependencies.
- **No `npm install`:** Use only packages already in `package.json` (`react`, `react-dom`, `react-router-dom`, `lucide-react`, `date-fns`) and Node's built-in `node:test`.
- **No backend / no database:** All state persists in `mediqueue:v1:*` browser LocalStorage via `src/services/storageService.js`.
- **Node ESM compatibility:** Every relative import inside `src/data/*.js`, `src/utils/*.js`, and `src/services/*.js` MUST use explicit `.js` extensions so `node --test` runs offline without a bundler.
- **Status-aware rollback reads:** Every rollback path across `patients`, `queue_tokens`, and `appointments` in `queueService.js` MUST use `readEntityCollectionResult` (never `readEntityCollection`) so a read failure never overwrites a collection with `[]`.
- **Numeric token ordering:** Parse numeric sequences (e.g., `TOK-99` → `99`, `TOK-103` → `103`) rather than lexicographical string sorting on `"TOK-..."` codes, tie-broken by `createdAt` ascending.
- **Do NOT run `git push` automatically.**

## Review Focus

1. **Status-aware rollback when `readEntityCollectionResult` fails during rollback:** A `getItem` failure or corrupted JSON on rollback must abort the rollback write (never saving `[]`) and return `{ ok: false, partialWrite: true, rollbackError, warning }`.
2. **Numeric token ordering (`TOK-99` vs `TOK-100`, `TOK-103` vs `TOK-104`):** `getNextWaitingToken` and `callNextPatient` must sort numerically by token sequence ascending (tie-broken by `createdAt`), regardless of scheduled appointment `time`.
3. **Walk-in closed-day enforcement & `SlotPicker` isolation:** `registerWalkIn` must reject doctors with `available: false` OR today's `DoctorSchedule` having `availableSlots: []`, flag walk-ins with `isWalkIn: true` so same-minute walk-ins don't collide, and keep `SlotPicker` free of walk-in times.
4. **Today-only check-in & single-active consultation guard:** `checkInAppointment` must reject non-today `BOOKED` visits and already-tokenized visits; `callNextPatient` and `startConsultation` must block simultaneous `CALLED`/`IN_CONSULTATION` entries for the same `(doctorId, queueDate)`.
5. **Non-destructive Doctor availability/schedule warnings:** Closing a date (`availableSlots: []`), removing a booked slot, or toggling `doctor.available = false` must keep all existing active appointments intact and return `affectedAppointments` + `warning`.

---

## File Map (Phase 2B)

| Task | Files | Responsibility |
|---|---|---|
| Task 1 (Days 11–12A) | `src/services/storageService.js`, `src/utils/{appointmentRules,validation,queueRules}.js`, `src/services/{doctorService,patientService}.js`, `tests/phase2b.test.mjs` | `readEntityCollectionResult`, walk-in `SlotPicker` isolation, numeric token rules, availability/schedule conflict warnings, `createPatient`, Part 1 tests |
| Task 2 (Days 13–15A) | `src/services/queueService.js`, `src/context/AppContext.jsx`, `tests/phase2b.test.mjs` | Check-in, walk-in, call-next, start, complete, cancel queue mutations with `readEntityCollectionResult` rollback, Context wiring, Part 2 tests |
| Task 3 (Days 11–12B) | `src/components/queue/QueueTokenList.jsx`, `src/components/doctors/{AvailabilityManager,DoctorAppointmentDetailsModal}.jsx`, `src/pages/doctor/{DoctorDashboard,DoctorSchedulePage,DoctorQueuePage}.jsx`, `src/components/layout/AppShell.jsx`, `src/App.jsx` | Doctor Dashboard upgrade (`useCurrentDate()`, CSS status bar), Schedule & Availability Manager, Doctor Queue page & routes |
| Task 4 (Days 13–15B) | `src/pages/receptionist/{ReceptionistDashboard,ReceptionistQueuePage,WalkInRegistrationPage}.jsx`, `src/components/layout/AppShell.jsx`, `src/App.jsx` | Receptionist Dashboard upgrade (`useCurrentDate()`), Clinic Queue monitor & token controls, Walk-In Registration form & routes |

---

### Task 1 (Days 11–12 Part A): Pure Queue/Schedule Rules, Validation, Doctor/Patient Services & Part 1 Tests (`node --test` RED → GREEN)

**Files:**
- Modify: `src/services/storageService.js` (add `readEntityCollectionResult`)
- Modify: `src/utils/appointmentRules.js` (filter `!appt.isWalkIn` for `SlotPicker` and scheduled `checkBookingConflict`)
- Modify: `src/utils/validation.js` (add `validateWalkInInput`, `validateScheduleSlotsInput`)
- Create: `src/utils/queueRules.js`
- Modify: `src/services/doctorService.js` (add `updateDoctorAvailability`, `saveDoctorSchedule`)
- Modify: `src/services/patientService.js` (add `createPatient`)
- Test: `tests/phase2b.test.mjs`

**Interfaces:**
- Produces:
  - `readEntityCollectionResult(storageKey, fallback = [], customStorage)` in `src/services/storageService.js` → `{ ok, value, error }`
  - `validateWalkInInput({ name, age, phone, gender, doctorId })`, `validateScheduleSlotsInput({ doctorId, date, availableSlots })` in `src/utils/validation.js`
  - `parseTokenSequence(tokenNumber)`, `sortWaitingTokens(tokens)`, `generateNextTokenNumber({ doctorId, queueDate, queueTokens, doctors })`, `getNextWaitingToken({ doctorId, queueDate, queueTokens })`, `validateQueueTransition({ currentStatus, nextStatus, doctorId, queueDate, queueTokens, excludeTokenId })` in `src/utils/queueRules.js`
  - `updateDoctorAvailability(doctorId, available, customStorage, now)` and `saveDoctorSchedule({ doctorId, date, availableSlots }, customStorage)` in `src/services/doctorService.js`
  - `createPatient({ name, age, phone, gender, userId = '' }, customStorage, now)` in `src/services/patientService.js`

- [ ] **Step 1: Write Part 1 failing tests in `tests/phase2b.test.mjs`**
  Cover:
  - `parseTokenSequence` & `sortWaitingTokens`: `TOK-99` sorts before `TOK-100`, `TOK-103` before `TOK-104`, with `createdAt` tie-break.
  - `generateNextTokenNumber`: `doc-1` today (`TOK-101`, `TOK-102`) produces `TOK-103`; `doc-2` today (`TOK-201`) produces `TOK-202`; `doc-3` with no tokens today produces `TOK-301`; guarantees uniqueness against existing tokens.
  - `validateQueueTransition`: allows `BOOKED→WAITING→CALLED→IN_CONSULTATION→COMPLETED` and `BOOKED/WAITING/CALLED→CANCELLED`; blocks `IN_CONSULTATION→CANCELLED` and simultaneous `CALLED` or `IN_CONSULTATION` for the same `(doctorId, queueDate)`.
  - `appointmentRules.js`: `isWalkIn: true` records (e.g., at `10:17` or `10:00`) are excluded from `getSlotBreakdownForDoctor` and `checkBookingConflict`.
  - `updateDoctorAvailability` & `saveDoctorSchedule`: closing a date (`availableSlots: []`) or removing an occupied slot returns non-empty `affectedAppointments` and `warning` while keeping existing active appointments untouched.
  - `createPatient` & `validateWalkInInput`: validates required name/phone/gender and age `1–120`, persists via `storageService.js`.

- [ ] **Step 2: Run `node --test tests/phase2b.test.mjs` to verify RED**
  Run: `node --test tests/phase2b.test.mjs`
  Expected: FAIL (`ERR_MODULE_NOT_FOUND` for `./src/utils/queueRules.js`).

- [ ] **Step 3: Implement `readEntityCollectionResult` in `src/services/storageService.js`**
  Return `{ ok: true, value: result.value, error: null }` on clean read, or `{ ok: false, value: null, error }` if `safeReadItem` failed or encountered corrupted data.

- [ ] **Step 4: Update `src/utils/appointmentRules.js`, `src/utils/validation.js`, and create `src/utils/queueRules.js`**
  Use explicit `.js` on all relative imports.

- [ ] **Step 5: Update `src/services/doctorService.js` and `src/services/patientService.js`**
  Use explicit `.js` on all relative imports (`./storageService.js`, `../utils/validation.js`, `../utils/dateHelpers.js`, `../utils/appointmentRules.js`).

- [ ] **Step 6: Run `node --test tests/phase2a.test.mjs tests/phase2b.test.mjs`, `npm run build`, and `npm run lint` to verify GREEN**
  Expected: All Phase 2A (`9/9`) and Phase 2B Part 1 tests pass, build exits 0, lint 0 warnings / 0 errors.

---

### Task 2 (Days 13–15 Part A): `queueService.js` with Status-Aware Rollback & `AppContext.jsx` Wiring (`node --test` RED → GREEN)

**Files:**
- Create: `src/services/queueService.js`
- Modify: `src/context/AppContext.jsx`
- Modify: `tests/phase2b.test.mjs` (Part 2 service & rollback tests)

**Interfaces:**
- Consumes: `STORAGE_KEYS`, `readEntityCollection`, `readEntityCollectionResult`, `saveEntityCollection` from `src/services/storageService.js`; `getDoctorById`, `updateDoctorAvailability`, `saveDoctorSchedule` from `src/services/doctorService.js`; `createPatient`, `getPatientById` from `src/services/patientService.js`; `queueRules.js`, `validation.js`, `dateHelpers.js`.
- Produces:
  - `getQueueByDoctor(doctorId, queueDate, customStorage)`
  - `getNextPatient(doctorId, queueDate, customStorage)`
  - `checkInAppointment(appointmentId, customStorage, now)`
  - `registerWalkIn({ name, age, phone, gender, doctorId }, customStorage, now)`
  - `callNextPatient(doctorId, queueDate, customStorage, now)`
  - `startConsultation(appointmentId, customStorage, now)`
  - `completeConsultation(appointmentId, customStorage, now)`
  - `cancelQueueEntry(appointmentId, customStorage, now)`
  - `AppContext` actions: `updateDoctorAvailability`, `saveDoctorSchedule`, `checkInAppointment`, `registerWalkIn`, `callNextPatient`, `startConsultation`, `completeConsultation`, `cancelQueueEntry`, plus `currentDoctor`.

- [ ] **Step 1: Add Part 2 failing tests in `tests/phase2b.test.mjs`**
  Cover:
  - `checkInAppointment`: converts today's `BOOKED` visit (`apt-6`) to `WAITING` + generates unique `QueueToken` (`TOK-103`), rejects tomorrow's `apt-2`, rejects duplicate check-in when already tokenized, and rolls back newly inserted token on `appointments` write failure.
  - `registerWalkIn`: rejects `doc-4` (`available: false`), rejects a doctor whose today `DoctorSchedule` has `availableSlots: []`, creates `Patient` + `QueueToken` + `Appointment` (`isWalkIn: true`, `WAITING`), allows two walk-ins in the same minute without slot conflict, and rolls back newly inserted patient/token on later write failures.
  - `callNextPatient`: calls lowest numeric token sequence (`TOK-103` before `TOK-104`) regardless of scheduled `time`, and rejects calling when a `CALLED` or `IN_CONSULTATION` entry already exists for `(doctorId, queueDate)`.
  - `startConsultation`, `completeConsultation`, `cancelQueueEntry`: enforce allowed transitions, sync both `appointments` and `queue_tokens`, send patient notifications when `userId` exists.
  - **Status-aware rollback test (`readEntityCollectionResult`):** Simulate `getItem` throwing or returning corrupted data during rollback of `queue_tokens` / `patients` → verify rollback aborts without overwriting storage with `[]` and returns `{ ok: false, partialWrite: true, rollbackError, warning }`.

- [ ] **Step 2: Run `node --test tests/phase2b.test.mjs` to verify RED**
  Expected: Part 2 tests FAIL (`ERR_MODULE_NOT_FOUND` for `./src/services/queueService.js`).

- [ ] **Step 3: Implement `src/services/queueService.js`**
  Ensure every rollback path across `patients`, `queue_tokens`, and `appointments` uses `readEntityCollectionResult` (never `readEntityCollection`) and restores/filters strictly by record ID rather than overwriting concurrent records.

- [ ] **Step 4: Wire Phase 2B actions and `currentDoctor` into `src/context/AppContext.jsx`**
  Refresh state slices cleanly only on `{ ok: true }` (or sync `partialWrite` collections + `storageWarning` when `result.partialWrite === true`).

- [ ] **Step 5: Run `node --test tests/phase2a.test.mjs tests/phase2b.test.mjs`, `npm run build`, and `npm run lint` to verify GREEN**

---

### Task 3 (Days 11–12 Part B): Doctor Workflows UI (`DoctorDashboard`, `DoctorSchedulePage`, `DoctorQueuePage`)

**Files:**
- Create: `src/components/queue/QueueTokenList.jsx`
- Create: `src/components/doctors/AvailabilityManager.jsx`
- Create: `src/components/doctors/DoctorAppointmentDetailsModal.jsx`
- Create: `src/pages/doctor/DoctorSchedulePage.jsx`
- Create: `src/pages/doctor/DoctorQueuePage.jsx`
- Modify: `src/pages/doctor/DoctorDashboard.jsx`
- Modify: `src/components/layout/AppShell.jsx`
- Modify: `src/App.jsx`

- [ ] **Step 1: Create `QueueTokenList.jsx`, `DoctorAppointmentDetailsModal.jsx`, and `AvailabilityManager.jsx`**
  - `AvailabilityManager`: profile `doctor.available` toggle + 14-day date selector + slot toggle pills + `"Mark Date Closed (Leave)"` (`availableSlots: []`), displaying a non-destructive warning listing all `affectedAppointments` (patient name, date, time, status) whenever active visits exist.
- [ ] **Step 2: Create `DoctorSchedulePage.jsx`, `DoctorQueuePage.jsx`, and upgrade `DoctorDashboard.jsx`**
  - Use `useCurrentDate()` in all three pages (no static `TODAY_ISO`).
  - `DoctorDashboard`: live KPI cards, CSS/Tailwind appointment status distribution bar (no `recharts`), quick links to `/doctor/schedule` and `/doctor/queue`, and next waiting / active consultation controls.
  - `DoctorSchedulePage`: Today / Upcoming / History tabs, patient details modal, and `AvailabilityManager`.
  - `DoctorQueuePage`: Today's doctor queue ordered by token sequence, Call Next, Start Consultation, Complete Consultation, and empty state.
- [ ] **Step 3: Enable Doctor `<NavLink>` routes in `AppShell.jsx` (`/doctor`, `/doctor/schedule`, `/doctor/queue`) and register them in `src/App.jsx`**
- [ ] **Step 4: Run tests, `npm run build`, and `npm run lint`**

---

### Task 4 (Days 13–15 Part B): Receptionist Workflows UI (`ReceptionistDashboard`, `ReceptionistQueuePage`, `WalkInRegistrationPage`)

**Files:**
- Modify: `src/pages/receptionist/ReceptionistDashboard.jsx`
- Create: `src/pages/receptionist/ReceptionistQueuePage.jsx`
- Create: `src/pages/receptionist/WalkInRegistrationPage.jsx`
- Modify: `src/components/layout/AppShell.jsx`
- Modify: `src/App.jsx`

- [ ] **Step 1: Upgrade `ReceptionistDashboard.jsx` with `useCurrentDate()`, currently serving token, next waiting patient, and quick actions (`/receptionist/queue`, `/receptionist/walk-in`)**
- [ ] **Step 2: Create `ReceptionistQueuePage.jsx`**
  - Filter by Doctor (`All Doctors` or specific doctor) and Date (default `todayIso`).
  - Today's `BOOKED` visits show enabled **Check In & Issue Token**; non-today `BOOKED` visits disable Check In with `"Scheduled for <date>"` hint while keeping View/Cancel available.
  - Active queue section (`QueueTokenList`) supports Call Next (per selected doctor), Start Consultation, Complete Consultation, and Cancel Entry (with confirmation `Modal` + non-crashing error alerts).
- [ ] **Step 3: Create `WalkInRegistrationPage.jsx`**
  - Controlled `FormInput`s (name, age, phone, gender) + available doctor `<select>` showing `"Closed Today"` status when today's `DoctorSchedule` has `availableSlots: []` (disabling unavailable/closed doctors or surfacing validation error cleanly).
  - On submit, calls `registerWalkIn(...)` and displays the newly assigned `QueueToken` banner + link to `/receptionist/queue`.
- [ ] **Step 4: Enable Receptionist `<NavLink>` routes in `AppShell.jsx` (`/receptionist`, `/receptionist/queue`, `/receptionist/walk-in`) and register them in `src/App.jsx`**
- [ ] **Step 5: Run full Phase 2A + 2B verification (`node --test tests/phase2a.test.mjs tests/phase2b.test.mjs`, `npm run build`, `npm run lint`, pure JS check) and pause before committing**

---

## Self-Review Checklist
- **Spec coverage:** Every item in Days 11–15 (`MEDIQUEUE_SPEC.md` Modules 5, 6, 8 and `2026-12-31-mediqueue-phase2b-design.md`) is mapped to Tasks 1–4.
- **Safeguards verified:**
  1. `readEntityCollectionResult` used on every rollback read across `patients`, `queue_tokens`, and `appointments`.
  2. Numeric token sequence parsing (`parseTokenSequence`) used for queue sorting (`TOK-99 < TOK-100`, `TOK-103 < TOK-104`).
  3. Walk-in closed-day enforcement (`availableSlots: []`), `isWalkIn: true` isolation from `SlotPicker`, today-only check-in, and non-destructive availability conflict warnings all covered by unit tests and UI.
- **Constraints honored:** Pure JS only, zero `npm install`, zero backend/DB, no `git push`.
