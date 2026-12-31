# MediQueue Phase 2B (Days 11–15) Design Document

**Date:** 2026-12-31  
**Scope:** Phase 2B — Doctor & Receptionist Queue Workflows (Days 11 to 15 of `docs/MEDIQUEUE_SPEC.md`)  
**Workspace Root:** `C:\Users\LENOVO\Desktop\Projetc\medical`  
**Status:** Approved (with user safeguards incorporated)

---

## 1. Executive Summary & Intent

Phase 2B brings MediQueue's clinic-staff workflows online across **Doctor** (Days 11–12) and **Receptionist** (Days 13–15) roles on top of Phase 1 (`storageService.js`) and Phase 2A (`doctorService.js`, `patientService.js`, `appointmentService.js`):
- **Days 11–12 (Doctor Workflows):** Upgraded `DoctorDashboard` (live today/upcoming/history breakdown + CSS status distribution bar), `/doctor/schedule` (today's schedule, upcoming & history tabs, patient appointment details modal, overall availability toggle, and per-date `DoctorSchedule` slot/leave manager with non-destructive conflict warnings), and `/doctor/queue` (waiting queue, Call Next, Start Consultation, Complete Consultation).
- **Days 13–15 (Receptionist Workflows):** Upgraded `ReceptionistDashboard` (clinic-wide live queue metrics, currently serving token, next waiting patient, quick actions), `/receptionist/queue` (doctor-wise queue view, check-in `BOOKED` patients with automatic daily token generation, Call Next, Start Consultation, Complete Consultation, and Cancel queue entry), and `/receptionist/walk-in` (fictional walk-in patient registration + instant `WAITING` appointment & queue token assignment).

### Goals
- Keep all queue state transition rules and token-numbering logic in pure, `node --test`-verified JavaScript modules (`src/utils/queueRules.js`, `src/utils/validation.js`).
- Keep `appointments` and `queue_tokens` strictly synchronized across every transition with per-record rollback recovery on partial storage failures.
- Allow doctors to manage both profile availability (`doctor.available`) and per-date `DoctorSchedule` slots/leave (`availableSlots: []`) while surfacing non-destructive warnings whenever active appointments would be affected.
- Replace static `TODAY_ISO` constants in Doctor and Receptionist dashboards with `useCurrentDate()`.

### Non-Goals (Deferred to Phase 2C & Phase 3)
- Admin Dashboard Doctor/Department management & Recharts analytics (Days 16–17).
- Notification Bell drawer UI and Phase 3 deployment/final audit (Days 18–20).

### Non-Negotiable Constraints
- **JavaScript only:** Zero `.ts` or `.tsx` files.
- **No `npm install`:** Use only packages already in `package.json` (`react`, `react-dom`, `react-router-dom`, `lucide-react`, `date-fns`) and Node's built-in `node:test`.
- **Node ESM explicit `.js` imports:** All relative imports inside `src/data/*.js`, `src/utils/*.js`, and `src/services/*.js` must use explicit `.js` extensions.
- **No backend / no database:** All mutations persist via `storageService.js` (`mediqueue:v1:*`).
- **Mentoring format:** Delivered in Step A–H format once approved.

---

## 2. Approaches Considered

| Approach | Summary | Tradeoffs | Decision |
|---|---|---|---|
| **1. Pure `queueRules.js` + `queueService.js` + Per-Record Rollback** | Centralize queue transition validation, single-active-consultation guards, and daily doctor-scoped token generation in `src/utils/queueRules.js`; implement check-in, walk-in, call-next, start, complete, and cancel in `src/services/queueService.js` using per-record rollback across `patients`, `queue_tokens`, and `appointments`. | Zero `localStorage` in UI, pure logic tested via `node --test`, reuses Phase 2A's CodeRabbit-verified rollback pattern, and cleanly supports future Supabase RPCs. | **Chosen** |
| **2. Queue Mutations Inside `appointmentService.js`** | Expand `appointmentService.js` to handle walk-in patients, token generation, and consultation transitions in one large file. | Mixes patient self-service booking with receptionist/doctor queue operations and bloats `appointmentService.js`. | Rejected |
| **3. UI-Managed Multi-Step State Updates** | Call `saveEntityCollection` separately from React components for `patients`, `appointments`, and `queue_tokens`. | Violates service boundaries and risks partial state corruption between `appointments` and `queue_tokens`. | Rejected |

---

## 3. Architecture, Routes & File Map

### Navigation & Routes (`src/App.jsx` & `src/components/layout/AppShell.jsx`)

| Route | Guard | Page | Sidebar Label |
|---|---|---|---|
| `/doctor` | `RoleRoute(['doctor'])` | `DoctorDashboard` | `Doctor Dashboard` (`end: true`) |
| `/doctor/schedule` | `RoleRoute(['doctor'])` | `DoctorSchedulePage` | `Today's Schedule` |
| `/doctor/queue` | `RoleRoute(['doctor'])` | `DoctorQueuePage` | `Waiting Patients` |
| `/receptionist` | `RoleRoute(['receptionist'])` | `ReceptionistDashboard` | `Reception Dashboard` (`end: true`) |
| `/receptionist/queue` | `RoleRoute(['receptionist'])` | `ReceptionistQueuePage` | `Clinic Queue` |
| `/receptionist/walk-in` | `RoleRoute(['receptionist'])` | `WalkInRegistrationPage` | `Walk-In Check-In` |

*(Admin sidebar links remain disabled with `"Phase 2"` badges until Phase 2C Days 16–17.)*

### Phase 2B Files

| Action | Path | Responsibility |
|---|---|---|
| Modify | `src/services/storageService.js` | Add `readEntityCollectionResult(storageKey, fallback, customStorage)` for status-aware rollback reads |
| Modify | `src/utils/appointmentRules.js` | Exclude `isWalkIn: true` appointments when building scheduled `SlotPicker` grids and checking scheduled slot collisions |
| Modify | `src/utils/validation.js` | Add `validateWalkInInput({ name, age, phone, gender, doctorId })` (required fields, age `1–120`, phone format) and `validateScheduleSlotsInput` |
| Create | `src/utils/queueRules.js` | Pure status transition table, single-active `CALLED`/`IN_CONSULTATION` guards, daily doctor-scoped token number generator, and next-waiting-patient selector |
| Modify | `src/services/doctorService.js` | Add `updateDoctorAvailability(doctorId, available, customStorage)` and `saveDoctorSchedule({ doctorId, date, availableSlots }, customStorage)` returning non-destructive `affectedAppointments` warnings |
| Modify | `src/services/patientService.js` | Add `createPatient({ name, age, phone, gender, userId }, customStorage)` with validation |
| Create | `src/services/queueService.js` | `getQueueByDoctor`, `getNextPatient`, `checkInAppointment`, `registerWalkIn`, `callNextPatient`, `startConsultation`, `completeConsultation`, `cancelQueueEntry` with per-record rollback and patient notifications |
| Modify | `src/context/AppContext.jsx` | Expose `currentDoctor` (matched via `User.email === Doctor.email`) and Phase 2B actions syncing `doctors`, `schedules`, `patients`, `appointments`, `queueTokens`, `notifications`, and partial-write warnings/errors |
| Create | `src/components/queue/QueueTokenList.jsx` | Reusable queue list/cards displaying token number (`font-mono`), patient details, doctor, `StatusBadge`, and role-appropriate action buttons |
| Create | `src/components/doctors/AvailabilityManager.jsx` | Profile availability toggle + 14-day date picker + slot toggles + "Mark Date Closed" (`availableSlots: []`) with non-destructive affected-bookings warning |
| Create | `src/components/doctors/DoctorAppointmentDetailsModal.jsx` | Patient & appointment details modal for Doctor and Receptionist views |
| Modify | `src/pages/doctor/DoctorDashboard.jsx` | Replace static `TODAY_ISO` with `useCurrentDate()`, add CSS status distribution bar, quick actions, and live queue call/complete controls |
| Create | `src/pages/doctor/DoctorSchedulePage.jsx` | Today / Upcoming / History tabs, patient details modal, and embedded `AvailabilityManager` |
| Create | `src/pages/doctor/DoctorQueuePage.jsx` | Doctor's live queue for today with Call Next, Start Consultation, Complete Consultation, and empty state |
| Modify | `src/pages/receptionist/ReceptionistDashboard.jsx` | Replace static `TODAY_ISO` with `useCurrentDate()`, show currently serving + next waiting patient + quick check-in/walk-in links |
| Create | `src/pages/receptionist/ReceptionistQueuePage.jsx` | Doctor-wise + date queue monitor, Check In `BOOKED` visits -> token generation, Call Next, Start Consultation, Complete, Cancel entry |
| Create | `src/pages/receptionist/WalkInRegistrationPage.jsx` | Fictional walk-in patient form (`FormInput`) + available doctor selector -> creates patient + `WAITING` appointment + daily queue token |
| Modify | `src/components/layout/AppShell.jsx` | Enable Doctor and Receptionist `<NavLink>` routes |
| Modify | `src/App.jsx` | Register `/doctor/schedule`, `/doctor/queue`, `/receptionist/queue`, `/receptionist/walk-in` inside `RoleRoute` |
| Create | `tests/phase2b.test.mjs` | Zero-install `node --test` suite covering queue rules, token uniqueness, rollback recovery, availability warnings, and walk-in validation |

---

## 4. Domain Rules & Edge Cases

### 4.1 Queue Status Transitions & Single-Active Guards (`queueRules.js`)
- **Valid Queue Lifecycle:**
  - `BOOKED` → `WAITING` (Receptionist check-in; strictly restricted to today's appointments `appointment.date === todayIso` with `queueDate = todayIso`, generating a unique daily `QueueToken`. On future/past dates, Check-In is disabled with a `"Scheduled for <date>"` hint while View/Cancel stay available.)
  - `WAITING` → `CALLED` (`callNextPatient` picks earliest waiting entry ordered by **numeric token sequence ascending**, tie-broken by `createdAt` ascending, parsed numerically rather than lexicographically on `"TOK-..."` strings so `TOK-99` sorts before `TOK-100` and `TOK-103` before `TOK-104`)
  - `CALLED` → `IN_CONSULTATION` (`startConsultation`; also allowed directly from `WAITING` when no patient is currently `CALLED` or `IN_CONSULTATION` for that doctor+date)
  - `IN_CONSULTATION` → `COMPLETED` (`completeConsultation`)
  - `BOOKED` / `WAITING` / `CALLED` → `CANCELLED` (`cancelQueueEntry` or receptionist cancellation)
- **Single-Active Consultation / Call Guard:**
  - For a given `(doctorId, queueDate)`, at most **one** appointment/token may be `IN_CONSULTATION`, and `callNextPatient` blocks calling another patient if an entry is already `CALLED` or `IN_CONSULTATION` for that doctor+date.
- **Walk-In Registration & Closed-Day Enforcement:**
  - `registerWalkIn` requires `doctor.available === true` AND checks today's `DoctorSchedule`: if a schedule exists for `(doctorId, todayIso)` with `availableSlots: []` (closed/leave override), walk-in registration is rejected.
  - Walk-in appointments set `isWalkIn: true`, `date: todayIso`, `time: format(now, 'HH:mm')`, `status: 'WAITING'`, and bypass scheduled `(doctorId, date, time)` collision checks so multiple walk-ins in the same minute succeed cleanly.
  - `appointmentRules.js` excludes `isWalkIn: true` records when computing scheduled `SlotPicker` slots and scheduled slot conflicts.
- **Daily Doctor-Scoped Token Numbering:**
  - Tokens are unique per `(doctorId, queueDate)` and one `Appointment` may have at most one active (non-`CANCELLED`) `QueueToken`.
  - Prefix convention: `doc-1` → `TOK-1xx`, `doc-2` → `TOK-2xx`, `doc-3` → `TOK-3xx`, etc. (using doctor index `(idx + 1) * 100`, or max numeric suffix + 1 among existing tokens for `(doctorId, queueDate)` so `doc-1` today with `TOK-101`, `TOK-102` issues `TOK-103`, and `doc-2` issues `TOK-202`). Always checks uniqueness against existing tokens for that doctor+date.

### 4.2 Doctor Availability & Non-Destructive Conflict Warnings (`doctorService.js`)
- **`updateDoctorAvailability(doctorId, available, customStorage)`:**
  - Updates `doctor.available` in `mediqueue:v1:doctors`.
  - When setting `available = false`, inspects `appointments` for active bookings (`BOOKED`, `WAITING`, `CALLED`, `IN_CONSULTATION`) on `date >= todayIso` and returns them as `affectedAppointments` + a clear `warning` string without modifying or deleting any appointment.
- **`saveDoctorSchedule({ doctorId, date, availableSlots }, customStorage)`:**
  - Upserts the `DoctorSchedule` record for `(doctorId, date)` in `mediqueue:v1:schedules` (sorting & deduplicating `availableSlots`, or storing `[]` for an explicit leave/closed date).
  - Compares against active appointments (`BOOKED`, `WAITING`, `CALLED`, `IN_CONSULTATION`) for `(doctorId, date)`:
    - If `availableSlots` is `[]`, every active appointment on that date is flagged in `affectedAppointments`.
    - Otherwise, every active appointment whose `time` is not in the new `availableSlots` is flagged in `affectedAppointments`.
  - Never auto-cancels or deletes active appointments; returns `{ ok: true, data: schedule, schedules, affectedAppointments, warning }`.

### 4.3 Multi-Collection Sync & Per-Record Rollback (`queueService.js`)
- Every queue operation updates `queue_tokens` and `appointments` (and `patients` for walk-ins) in a deterministic order with status-aware per-record rollback:
  - Every rollback path MUST use `readEntityCollectionResult` (never `readEntityCollection`) across `patients`, `queue_tokens`, and `appointments`, aborting rollback with `partialWrite: true` and `rollbackError` if a read fails rather than overwriting any collection with `[]`.
  - **Check-in (`checkInAppointment`):** Writes new `QueueToken` first, then updates `Appointment` (`status: 'WAITING'`, `tokenId`). If `APPOINTMENTS` save fails, removes only the newly inserted token ID from current `queue_tokens` (or returns `partialWrite: true` if rollback fails).
  - **Status transitions (`callNextPatient`, `startConsultation`, `completeConsultation`, `cancelQueueEntry`):** Updates `QueueToken.status` first (idempotent on retry), then updates `Appointment.status`. If `APPOINTMENTS` save fails, re-reads `queue_tokens` and restores only `previousToken` by ID (or returns `partialWrite: true` + `rollbackError` + `queueTokens` if rollback fails).
  - **Walk-in registration (`registerWalkIn`):** Validates fictional patient fields + available doctor (`doctor.available === true`), writes new `Patient` -> writes new `QueueToken` (`WAITING`) -> writes new `Appointment` (`WAITING`, `tokenId`), rolling back only newly inserted IDs if a later write fails.
  - **Notifications:** Uses the Phase 2A non-blocking helper (`appendPatientNotification`) whenever the patient has a `userId`, surfacing notification save failures as a non-blocking `warning`.

---

## 5. Verification Plan (Phase 2B)

1. **Automated Unit Tests (`node --test tests/phase2b.test.mjs` + `tests/phase2a.test.mjs`):**
   - Token generation produces unique sequential daily doctor-scoped tokens (`TOK-103`, `TOK-202`), restricts check-in strictly to `appointment.date === todayIso` (rejecting tomorrow/yesterday), and rejects duplicate token creation for an already-checked-in appointment.
   - `getNextPatient` / `callNextPatient` calls by token sequence ascending (tie-broken by `createdAt`), even when an `11:30` appointment checked in earlier than a `10:30` appointment.
   - Allowed transitions (`BOOKED` → `WAITING` → `CALLED` → `IN_CONSULTATION` → `COMPLETED`, and `CANCELLED` sync) succeed while invalid transitions and double `CALLED`/`IN_CONSULTATION` per doctor+date are rejected.
   - Walk-in registration validates fields, rejects unavailable doctors (`doc-4`) AND doctors whose today `DoctorSchedule` has `availableSlots: []`, flags `isWalkIn: true` so same-minute walk-ins succeed and are excluded from `SlotPicker` scheduled slots, and rolls back cleanly on simulated storage errors.
   - Per-record rollback & double-failure `partialWrite: true` handling across `queue_tokens` and `appointments` (preserving concurrent records).
   - `updateDoctorAvailability` and `saveDoctorSchedule` (`availableSlots: []` and slot removal) flag `affectedAppointments` in `warning` without deleting/cancelling existing appointments.
2. **Build, Lint & Pure JS Check:**
   - `node --test tests/phase2a.test.mjs tests/phase2b.test.mjs` passes 100%.
   - `npm run build` exits `0`.
   - `npm run lint` (`oxlint`) reports `0` warnings and `0` errors.
   - Zero `.ts` / `.tsx` / `tsconfig*.json` files.
3. **Browser Verification:**
   - Workflow 2 (Receptionist check-in `BOOKED` visit -> token generated -> register walk-in -> Call Next) and Workflow 3 (Doctor calls next -> starts consultation -> completes -> stats & availability update, plus schedule leave warning when removing an active slot).

---

## 6. Decisions Left to the Builder
- Exact layout/copy for the Doctor CSS status distribution bar and Walk-In form controls using existing `FormInput`, `Button`, `StatusBadge`, `DashboardCard`, `EmptyState`, and `Modal` components.
- Exact walk-in appointment `time` label (e.g., current `HH:mm` rounded or formatted at check-in time).
