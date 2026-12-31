# MediQueue Phase 2A (Days 6–10) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to execute this plan task-by-task in the **Step A to Step H mentoring format** from `docs/MEDIQUEUE_SPEC.md`, pausing after each Day/Task for user verification before committing. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement Phase 2A (Days 6–10) of MediQueue inside `medical/`: Doctor Directory (search, department/availability filters, sorting, `DoctorCard`, `DoctorProfileModal`), Patient Dashboard enhancements, `AppShell` route-based `NavLink` highlighting, and Appointment Management (`appointmentService.js`, `AppointmentTable`, booking/reschedule/details/cancel modals, duplicate prevention, slot availability, queue-token sync, and patient notifications).

**Architecture:** Pure business rules live in `src/utils/` (`dateHelpers.js`, `validation.js`, `appointmentRules.js`); domain services (`doctorService.js`, `patientService.js`, `appointmentService.js`) read/write strictly through `storageService.js`; `AppContext.jsx` syncs React state and surfaces partial-write warnings or storage errors without crashing UI components.

**Tech Stack:** JavaScript (ES6+), React 19, Vite, Tailwind CSS v4, `react-router-dom`, `lucide-react`, `date-fns`, browser `localStorage`, Node built-in `node:test`.

**Spec:** [2026-12-30-mediqueue-phase2a-design.md](../specs/2026-12-30-mediqueue-phase2a-design.md) and [MEDIQUEUE_SPEC.md](../../MEDIQUEUE_SPEC.md)

---

## Global Constraints

- **JavaScript only:** Zero `.ts` or `.tsx` files and zero TypeScript dependencies.
- **No `npm install`:** Use only packages already in `package.json` (`react`, `react-dom`, `react-router-dom`, `lucide-react`, `date-fns`) and Node's built-in `node:test`.
- **No backend / no database:** All state persists in `mediqueue:v1:*` browser LocalStorage via `src/services/storageService.js`.
- **Node ESM compatibility:** Every relative import inside `src/data/*.js`, `src/utils/*.js`, and `src/services/*.js` MUST use explicit `.js` extensions (e.g., `'../utils/appointmentRules.js'`) so `node --test tests/phase2a.test.mjs` runs offline directly in Node.
- **Explicit leave override:** A matching `DoctorSchedule` with `availableSlots: []` means strictly 0 open slots (never fall back to generated 14-day slots). Non-empty schedules union `schedule.availableSlots` with all existing `appointments` on that `doctorId + date` so cancelling older Phase 1 seeded bookings frees the slot instead of hiding it.
- **Queue token sync:** Patient cancel/reschedule is permitted for `BOOKED`, `WAITING`, and `CALLED` (locked for `COMPLETED`, `CANCELLED`, `IN_CONSULTATION`). Cancelling or rescheduling an appointment with a non-null `tokenId` marks the linked `QueueToken` as `CANCELLED` (and reschedule resets `tokenId: null`, `status: 'BOOKED'`).
- **Partial write handling:** When an appointment write succeeds (`{ ok: true }`) but the optional patient notification write fails, `appointmentService` returns `{ ok: true, ..., warning }` and `AppContext` still refreshes state for the saved appointment while surfacing `storageWarning`.
- **Mentoring cadence:** Deliver each task in Step A–H format and verify build, lint, tests, and browser behavior before committing.

## Review Focus

1. **Explicit leave override (`availableSlots: []`) vs. non-empty schedule union:** Empty `availableSlots: []` must stay closed (0 slots), while a non-empty schedule must union existing `appointments` on that `doctorId + date` (including `CANCELLED`) so cancelling a seeded booking in older LocalStorage frees that slot.
2. **Past-slot cutoff on today (`date === todayIso`):** Slots `<=` current local time must be marked `'past'` and rejected by `createAppointment` / `rescheduleAppointment`, while future slots on today and all slots on tomorrow..+14 days remain selectable.
3. **Doctor + patient double-booking & reschedule self-exclusion:** Both doctor-slot conflicts and patient same-time conflicts across active statuses (`BOOKED`, `WAITING`, `CALLED`, `IN_CONSULTATION`) must fail cleanly; rescheduling must exclude `appointmentId` from both checks.
4. **Status lock & `QueueToken` sync:** `COMPLETED`, `CANCELLED`, and `IN_CONSULTATION` cannot be cancelled or rescheduled; cancelling/rescheduling a `WAITING` or `CALLED` visit with a `tokenId` marks the linked `QueueToken` `CANCELLED`.
5. **Partial notification write failure & full storage quota failure:** Notification write failure must still commit/refresh the appointment and show `storageWarning`; appointment write `QuotaExceededError` must return `{ ok: false, error }` without mutating UI state.

---

## File Map (Phase 2A)

| Task | Files | Responsibility |
|---|---|---|
| Task 1 (Days 6–7A) | `src/data/seedData.js`, `src/services/storageService.js`, `src/utils/{dateHelpers,validation,appointmentRules}.js`, `src/services/{doctorService,patientService}.js`, `tests/phase2a.test.mjs` | Seed schedule expansion, `readEntityCollection`, pure date/validation/slot rules, read services, Part 1 `node --test` suite |
| Task 2 (Days 6–7B) | `src/components/doctors/{DoctorCard,DoctorProfileModal}.jsx`, `src/pages/patient/DoctorDirectoryPage.jsx`, `src/components/layout/AppShell.jsx`, `src/pages/patient/PatientDashboard.jsx`, `src/App.jsx` | Doctor Directory search/filter/sort UI, profile modal, `NavLink` active sidebar, enhanced Patient Dashboard |
| Task 3 (Days 8–10A) | `src/services/appointmentService.js`, `src/context/AppContext.jsx`, `tests/phase2a.test.mjs` | Booking/cancel/reschedule mutations, duplicate checks, token sync, notifications, Context sync + Part 2 `node --test` suite |
| Task 4 (Days 8–10B) | `src/components/appointments/{AppointmentTable,BookingModal,RescheduleModal,AppointmentDetailsModal}.jsx`, `src/pages/patient/PatientAppointmentsPage.jsx`, `src/pages/patient/{DoctorDirectoryPage,PatientDashboard}.jsx`, `src/App.jsx` | Appointment Table, Booking/Reschedule/Details/Cancel modals, `/patient/appointments` page, full Workflow 1 verification |

---

### Task 1 (Days 6–7 Part A): Pure Utilities, Read Services & Slot Rules (`node --test` RED → GREEN)

**Files:**
- Modify: `src/data/seedData.js` (expand `sched-1..5` `availableSlots` to full session lists)
- Modify: `src/services/storageService.js` (export `readEntityCollection(storageKey, fallback = [], customStorage)`)
- Create: `src/utils/dateHelpers.js`
- Create: `src/utils/validation.js`
- Create: `src/utils/appointmentRules.js`
- Create: `src/services/doctorService.js`
- Create: `src/services/patientService.js`
- Test: `tests/phase2a.test.mjs`

**Interfaces:**
- Consumes: `STORAGE_KEYS`, `safeReadItem` semantics in `src/services/storageService.js`; `date-fns` (`format`, `addDays`, `isValid`, `parseISO`).
- Produces:
  - `readEntityCollection(storageKey, fallback = [], customStorage)` in `storageService.js`
  - `DEFAULT_CLINIC_SLOTS`, `MAX_BOOKING_DAYS = 14`, `getTodayIso(now)`, `getMaxBookingDateIso(now, days)`, `getUpcomingDates(now, days)`, `formatDisplayDate(dateIso)`, `isPastSlotOnDate(dateIso, timeSlot, now)` in `src/utils/dateHelpers.js`
  - `isValidDateIso(dateStr)`, `isValidTimeSlot(timeStr)`, `validateBookingInput({ patientId, doctorId, date, time })`, `validateRescheduleInput({ appointmentId, date, time })` in `src/utils/validation.js`
  - `ACTIVE_SLOT_STATUSES`, `PATIENT_MODIFIABLE_STATUSES`, `LOCKED_APPOINTMENT_STATUSES`, `getSlotBreakdownForDoctor({ doctor, date, schedules, appointments, excludeAppointmentId = null, now = new Date() })`, `checkBookingConflict({ patientId, doctorId, date, time, appointments, excludeAppointmentId = null })`, `canModifyAppointment(appointment)` in `src/utils/appointmentRules.js`
  - `getDoctors(customStorage)`, `getDoctorById(id, customStorage)`, `getDepartments(customStorage)`, `searchDoctors(filters, customStorage)` in `src/services/doctorService.js`
  - `getPatients(customStorage)`, `getPatientById(id, customStorage)`, `getPatientByUserId(userId, customStorage)` in `src/services/patientService.js`

- [ ] **Step 1: Write Part 1 failing tests in `tests/phase2a.test.mjs`**
  Cover:
  - Explicit leave override (`availableSlots: []`) returns `0` open slots and `isClosedBySchedule: true` (does NOT fall back to 14-day defaults).
  - Non-empty schedule unions existing appointments (`apt-2` at `11:00`, even after `CANCELLED`) so cancelling frees `11:00` instead of hiding it.
  - Past slots on `today` (`<= now`) have `status: 'past'` and are excluded from `availableSlots`.
  - Unavailable doctor (`available: false`, e.g., `doc-4`) returns `0` open slots.
  - `checkBookingConflict` blocks doctor-slot conflicts and patient same-time double-bookings, while excluding `excludeAppointmentId` during reschedule.
  - `canModifyAppointment` returns `true` for `BOOKED`/`WAITING`/`CALLED` and `false` for `COMPLETED`/`CANCELLED`/`IN_CONSULTATION`.
  - `searchDoctors` filters by query, `departmentId`, `availableOnly`, and sorts by `name-asc`, `experience-desc`, `fee-asc`, `fee-desc`.

- [ ] **Step 2: Run `node --test tests/phase2a.test.mjs` to verify RED**
  Run: `node --test tests/phase2a.test.mjs`
  Expected: FAIL (`ERR_MODULE_NOT_FOUND` for missing `src/utils/...` and `src/services/...`).

- [ ] **Step 3: Implement `seedData.js` full session slots & `storageService.js` `readEntityCollection`**
  - Update `sched-1..5` in `src/data/seedData.js` (`sched-1`: `['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00']`, `sched-3`: `['09:45', '10:30', '11:30', '12:00']`, `sched-4`: `['09:30', '10:00', '11:00', '11:30']`, `sched-5`: `['13:00', '14:00', '14:30', '15:00', '16:00']`).
  - Export `readEntityCollection(storageKey, fallback = [], customStorage)` in `src/services/storageService.js` reusing `safeReadItem` + `resolveStorage`, returning an array safely.

- [ ] **Step 4: Implement `src/utils/dateHelpers.js`, `src/utils/validation.js`, and `src/utils/appointmentRules.js`**
  Use explicit `.js` on all relative imports.

- [ ] **Step 5: Implement `src/services/doctorService.js` and `src/services/patientService.js`**
  Use explicit `.js` on all relative imports (`./storageService.js`).

- [ ] **Step 6: Run `node --test`, `npm run build`, and `npm run lint` to verify GREEN**
  Run: `node --test tests/phase2a.test.mjs; npm run build; npm run lint`
  Expected: All Part 1 tests pass, build exits 0, lint 0 warnings / 0 errors.

- [ ] **Step 7: Pause for user verification & commit Task 1**
  Commit message (after user confirms): `feat(phase2a): add scheduling rules, validation utils, and doctor/patient services`

---

### Task 2 (Days 6–7 Part B): Doctor Directory, Doctor Profile Modal, `AppShell` Route Matching & Enhanced Patient Dashboard

**Files:**
- Create: `src/components/doctors/DoctorCard.jsx`
- Create: `src/components/doctors/DoctorProfileModal.jsx`
- Create: `src/pages/patient/DoctorDirectoryPage.jsx`
- Modify: `src/components/layout/AppShell.jsx`
- Modify: `src/pages/patient/PatientDashboard.jsx`
- Modify: `src/App.jsx`

**Interfaces:**
- Consumes: `Button`, `DashboardCard`, `EmptyState`, `Modal`, `SearchBar`, `StatusBadge` from `src/components/common`; `searchDoctors`, `getDoctorById` semantics / `getSlotBreakdownForDoctor` from `src/utils/appointmentRules.js`; `useApp()` from `src/context/useApp.js`.
- Produces:
  - `DoctorCard({ doctor, departmentName, nextAvailableSummary, onView, onBook })`
  - `DoctorProfileModal({ isOpen, onClose, doctor, department, schedules, appointments, onBook })`
  - `DoctorDirectoryPage` at `/patient/doctors`
  - Route-aware `AppShell` using `NavLink` (`end` on root role route `/patient`, `/doctor`, `/receptionist`, `/admin`)
  - Enhanced `PatientDashboard` with Quick Actions (`Find Doctors`, `My Appointments`) and Recent/Upcoming visits list.

- [ ] **Step 1: Create `DoctorCard.jsx` and `DoctorProfileModal.jsx`**
  - `DoctorCard`: displays initials avatar, `doctor.name`, `doctor.specialty` / `departmentName`, `doctor.experience` years, consultation fee, `StatusBadge` (`ACTIVE` when `doctor.available`, `"Unavailable"` via `INACTIVE` badge when `doctor.available === false`), `"View Profile"` button, and `"Book Appointment"` button (`disabled={!doctor.available}`).
  - `DoctorProfileModal`: uses Phase 1 `Modal`, displays doctor details, department description, experience, fee, today's open slot preview (`getSlotBreakdownForDoctor`), and `"Book Appointment"` button (disabled if unavailable).

- [ ] **Step 2: Create `DoctorDirectoryPage.jsx`**
  - Renders inside `<AppShell title="Find Doctors">`.
  - Filter bar: `SearchBar` (name/specialty), Department `<select>` (`All Departments` + active `departments`), Availability `<select>` (`All Doctors` | `Available Only`), Sort `<select>` (`name-asc`, `experience-desc`, `fee-asc`, `fee-desc`).
  - Syncs or supports query filtering cleanly, renders responsive `DoctorCard` grid, shows `EmptyState` with `"Reset Filters"` action when empty, and opens `DoctorProfileModal` on `onView` (with temporary Day 6–7 notice or callback on `onBook` wired to `BookingModal` in Task 4).

- [ ] **Step 3: Upgrade `AppShell.jsx`, `PatientDashboard.jsx`, and `src/App.jsx`**
  - In `AppShell.jsx`: convert `ROLE_NAV_ITEMS.patient` (`Patient Dashboard` -> `/patient`, `Find Doctors` -> `/patient/doctors`, `My Appointments` -> `/patient/appointments`) to active `<NavLink>` items using `end={item.to === '/patient'}` so only the current route highlights in `bg-primary text-white`. Keep Doctor/Receptionist/Admin future routes disabled with `"Phase 2"` badges until Days 11–17.
  - In `PatientDashboard.jsx`: add Quick Actions (`Browse Doctors` -> `/patient/doctors`, `My Appointments` -> `/patient/appointments`) and a clean upcoming visits preview list (up to 4 items).
  - In `src/App.jsx`: add `/patient/doctors` -> `DoctorDirectoryPage` (and temporary `/patient/appointments` placeholder or route ready for Task 4) inside `<RoleRoute allowedRoles={['patient']}>`.

- [ ] **Step 4: Run tests, build, and lint**
  Run: `node --test tests/phase2a.test.mjs; npm run build; npm run lint`
  Expected: Tests pass, build exits 0, lint 0 warnings / 0 errors.

- [ ] **Step 5: Pause for browser verification & commit Task 2**
  Commit message (after user confirms): `feat(phase2a): add doctor directory, profiles, and enhanced patient dashboard`

---

### Task 3 (Days 8–10 Part A): `appointmentService.js` & `AppContext.jsx` Persistence (`node --test` RED → GREEN)

**Files:**
- Create: `src/services/appointmentService.js`
- Modify: `src/context/AppContext.jsx`
- Test: `tests/phase2a.test.mjs` (Part 2 service mutation tests)

**Interfaces:**
- Consumes: `STORAGE_KEYS`, `readEntityCollection`, `saveEntityCollection` from `src/services/storageService.js`; `validateBookingInput`, `validateRescheduleInput` from `src/utils/validation.js`; `getSlotBreakdownForDoctor`, `checkBookingConflict`, `canModifyAppointment` from `src/utils/appointmentRules.js`.
- Produces:
  - `getAppointments(customStorage)`, `getAppointmentById(id, customStorage)`, `getPatientAppointments(patientId, customStorage)`, `getDoctorAppointments(doctorId, date, customStorage)`
  - `createAppointment({ patientId, doctorId, date, time }, customStorage)` -> `{ ok, data, appointments, queueTokens, notifications, warning, error }`
  - `cancelAppointment(appointmentId, customStorage)` -> `{ ok, data, appointments, queueTokens, notifications, warning, error }`
  - `rescheduleAppointment(appointmentId, { date, time }, customStorage)` -> `{ ok, data, appointments, queueTokens, notifications, warning, error }`
  - `AppContext` methods: `bookAppointment({ doctorId, date, time })`, `cancelAppointment(appointmentId)`, `rescheduleAppointment(appointmentId, { date, time })`

- [ ] **Step 1: Add Part 2 failing tests in `tests/phase2a.test.mjs`**
  Cover:
  - `createAppointment` saves new `BOOKED` appointment, rejects unavailable doctor, rejects `availableSlots: []` date, rejects past slot on today, rejects doctor conflict, rejects patient double-booking, and creates patient `Notification` when `patient.userId` exists (skips notification for walk-in `userId: ''`).
  - `cancelAppointment` marks `BOOKED` as `CANCELLED`, frees the slot (including on older Phase 1 LocalStorage data where `sched-4` didn't list `11:00`), marks linked `QueueToken` `CANCELLED` when cancelling a `WAITING`/`CALLED` visit, appends `warning` notification, and blocks `COMPLETED`/`CANCELLED`/`IN_CONSULTATION`.
  - `rescheduleAppointment` excludes its own `appointmentId` from conflict checks, updates `date`/`time`, resets `status: 'BOOKED'` & `tokenId: null`, marks any old linked `QueueToken` `CANCELLED`, and blocks `COMPLETED`/`CANCELLED`/`IN_CONSULTATION`.
  - Storage failure handling: `QuotaExceededError` on `appointments` save returns `{ ok: false, error }` without mutating state; `QuotaExceededError` only on `notifications` save returns `{ ok: true, data, ..., warning }`.

- [ ] **Step 2: Run `node --test tests/phase2a.test.mjs` to verify RED**
  Run: `node --test tests/phase2a.test.mjs`
  Expected: Part 2 tests FAIL (`ERR_MODULE_NOT_FOUND` for `./src/services/appointmentService.js`).

- [ ] **Step 3: Implement `src/services/appointmentService.js`**
  Use explicit `.js` on all relative imports (`./storageService.js`, `../utils/validation.js`, `../utils/appointmentRules.js`, `../utils/dateHelpers.js`).

- [ ] **Step 4: Wire `bookAppointment`, `cancelAppointment`, `rescheduleAppointment` into `src/context/AppContext.jsx`**
  - Resolve current patient via `getPatientByUserId(currentUser.id)` (or lookup from `appData.patients`).
  - Refresh `appointments`, `queueTokens`, and `notifications` ONLY when `result.ok === true`.
  - If `result.warning` is returned (e.g., partial notification write failure), call `setStorageWarning(result.warning)` while keeping the completed appointment refreshed in state!
  - If `!result.ok`, leave `appData` untouched and return `{ ok: false, error: result.error }`.

- [ ] **Step 5: Run `node --test`, `npm run build`, and `npm run lint` to verify GREEN**
  Run: `node --test tests/phase2a.test.mjs; npm run build; npm run lint`
  Expected: All Part 1 + Part 2 tests pass, build exits 0, lint 0 warnings / 0 errors.

- [ ] **Step 6: Pause for verification & commit Task 3**
  Commit message (after user confirms): `feat(phase2a): add appointmentService mutations, token sync, and Context wiring`

---

### Task 4 (Days 8–10 Part B): `AppointmentTable`, Booking/Reschedule/Details/Cancel Modals & `PatientAppointmentsPage`

**Files:**
- Create: `src/components/appointments/AppointmentTable.jsx`
- Create: `src/components/appointments/BookingModal.jsx`
- Create: `src/components/appointments/RescheduleModal.jsx`
- Create: `src/components/appointments/AppointmentDetailsModal.jsx`
- Create: `src/pages/patient/PatientAppointmentsPage.jsx`
- Modify: `src/pages/patient/DoctorDirectoryPage.jsx` (wire `BookingModal`)
- Modify: `src/pages/patient/PatientDashboard.jsx` (wire `AppointmentDetailsModal`, `RescheduleModal`, Cancel `Modal`)
- Modify: `src/App.jsx` (wire `/patient/appointments` -> `PatientAppointmentsPage`)

**Interfaces:**
- Consumes: `Button`, `EmptyState`, `Modal`, `SearchBar`, `StatusBadge` from `src/components/common`; `getSlotBreakdownForDoctor`, `canModifyAppointment` from `src/utils/appointmentRules.js`; `getTodayIso`, `getMaxBookingDateIso`, `formatDisplayDate` from `src/utils/dateHelpers.js`; `useApp()` from `src/context/useApp.js`.
- Produces:
  - `AppointmentTable({ appointments, doctorsById, departmentsById, tokensById, role = 'patient', onView, onCancel, onReschedule })`
  - `BookingModal({ isOpen, onClose, doctor, departmentName, schedules, appointments, onBooked })`
  - `RescheduleModal({ isOpen, onClose, appointment, doctor, schedules, appointments, onRescheduled })`
  - `AppointmentDetailsModal({ isOpen, onClose, appointment, doctor, department, token, onReschedule, onCancel })`
  - `PatientAppointmentsPage` at `/patient/appointments`

- [ ] **Step 1: Implement `AppointmentTable.jsx` and `AppointmentDetailsModal.jsx`**
  - `AppointmentTable`: responsive desktop `<table>` (`hidden md:block`) + mobile stacked cards (`md:hidden`), showing doctor, department, date/time, queue token (`font-mono`), `StatusBadge`, and `View` / `Reschedule` / `Cancel` actions (disabling/hiding `Reschedule` and `Cancel` when `!canModifyAppointment(appointment)`).
  - `AppointmentDetailsModal`: displays appointment metadata, doctor & department details, token info if present, and quick `Reschedule` / `Cancel` buttons when modifiable.

- [ ] **Step 2: Implement `BookingModal.jsx` and `RescheduleModal.jsx`**
  - Both render inside Phase 1 accessible `Modal`, offer `<input type="date">` constrained to `[today, today + 14 days]` plus quick date buttons (Today, Tomorrow), render interactive time slot buttons showing open vs `Booked` / `Past` disabled states (and an `EmptyState` / notice when `isClosedBySchedule` is true for `availableSlots: []`), display inline conflict/validation errors, and disable submit while saving (`loading`).
  - `RescheduleModal` passes `excludeAppointmentId: appointment.id` to `getSlotBreakdownForDoctor` so the patient's own current slot doesn't block keeping/adjusting around it, and shows current visit summary clearly.

- [ ] **Step 3: Implement `PatientAppointmentsPage.jsx` and wire `DoctorDirectoryPage.jsx`, `PatientDashboard.jsx`, and `src/App.jsx`**
  - `PatientAppointmentsPage`: status filter tabs (`All`, `Upcoming`, `Completed`, `Cancelled`), `SearchBar`, `AppointmentTable`, `EmptyState` linking to `/patient/doctors`, plus Details, Reschedule, and Cancel Confirmation `Modal`s and inline feedback banners.
  - Connect `BookingModal` to `DoctorDirectoryPage` (with success banner + shortcut to `/patient/appointments`).
  - Connect `AppointmentDetailsModal`, `RescheduleModal`, and Cancel Confirmation `Modal` to `PatientDashboard`'s Next Appointment & Upcoming list.
  - Route `/patient/appointments` in `src/App.jsx` inside `<RoleRoute allowedRoles={['patient']}>`.

- [ ] **Step 4: Run full Phase 2A verification & pure JS check**
  Run: `node --test tests/phase2a.test.mjs; npm run build; npm run lint; (Get-ChildItem -Recurse -Include *.ts,*.tsx,tsconfig*.json src,public,tests,index.html,vite.config.js,package.json).Count`
  Expected: All unit tests pass, `npm run build` exits 0, `npm run lint` reports 0 warnings / 0 errors, and TS file count is `0`.

- [ ] **Step 5: Pause for full Workflow 1 browser verification & commit Task 4**
  Verify in browser: Patient role -> Find Doctors -> search/filter/sort -> View Profile -> Book Appointment -> My Appointments & reload persistence -> Duplicate booking prevention -> Reschedule -> Cancel -> **Reset Demo Data** (to verify updated `seedData.js` full schedules).
  Commit message (after user confirms): `feat(phase2a): add appointment table, booking/reschedule modals, and patient appointments page`

---

## Self-Review Checklist

- **Spec coverage:** Every item in Phase 2A (`MEDIQUEUE_SPEC.md` Days 6–10 and `2026-12-30-mediqueue-phase2a-design.md`) maps cleanly to Tasks 1–4.
- **Safeguards verified:**
  1. `availableSlots: []` leave override stays strictly closed (`0` slots), while non-empty schedules union existing appointments (`CANCELLED` included).
  2. Cancelling/rescheduling `WAITING`/`CALLED` appointments syncs linked `QueueToken` (`CANCELLED`) and resets `tokenId: null` on reschedule.
  3. Partial notification write failures refresh appointment state and surface `storageWarning`.
  4. Explicit `.js` extensions on all relative imports inside `src/data/*.js`, `src/utils/*.js`, and `src/services/*.js` for offline `node --test`.
- **Constraints honored:** Pure JS only, zero `npm install`, zero backend/DB, Step A–H delivery per task.
