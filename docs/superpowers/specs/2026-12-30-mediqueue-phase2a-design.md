# MediQueue Phase 2A (Days 6–10) Design Document

**Date:** 2026-12-30  
**Scope:** Phase 2A — Doctor Directory, Patient Dashboard Enhancements & Appointment Management (Days 6 to 10 of `docs/MEDIQUEUE_SPEC.md`)  
**Workspace Root:** `C:\Users\LENOVO\Desktop\Projetc\medical`  
**Status:** Approved (with user safeguards incorporated)

---

## 1. Executive Summary & Intent

Phase 2A builds MediQueue's core patient-facing clinical workflow on top of the Phase 1 foundation:
- **Days 6–7 (Doctor Directory & Patient Dashboard Enhancements):** Pure business utilities (`dateHelpers.js`, `validation.js`, `appointmentRules.js`), domain services (`doctorService.js`, `patientService.js`), reusable `DoctorCard` and `DoctorProfileModal`, `DoctorDirectoryPage` (`/patient/doctors`) with search/department/availability/sort controls, `AppShell` route-based active navigation (`NavLink`), and an upgraded `PatientDashboard` with quick actions and upcoming appointment list.
- **Days 8–10 (Appointment Management):** `appointmentService.js` (booking, cancellation, rescheduling, duplicate & conflict prevention), `AppointmentTable`, `BookingModal`, `RescheduleModal`, `AppointmentDetailsModal`, Cancel Confirmation `Modal`, and `PatientAppointmentsPage` (`/patient/appointments`) wired cleanly through `AppContext.jsx`.

### Goals
- Keep all business rules in pure, testable JavaScript utility modules (`src/utils/`) and all persistence in domain services (`src/services/`) layered strictly on top of `storageService.js`.
- Support hybrid derived slot availability that honors explicit `DoctorSchedule` overrides (including `availableSlots: []` clinic-closed/leave dates) and disables past time slots on today.
- Prevent duplicate bookings for both the doctor and the patient, enforce reschedule/cancellation status locks, and handle unavailable doctors cleanly.
- Verify every business rule and service mutation with Node's built-in `node --test` runner (zero extra packages installed).

### Non-Goals (Deferred to Phase 2B/2C & Phase 3)
- Doctor Dashboard consultation workflow & availability editing (Days 11–12).
- Receptionist Dashboard walk-in registration & queue token generation/calling (Days 13–15).
- Admin Dashboard doctor/department CRUD & Recharts analytics (Days 16–17).
- Production deployment & final polish pass (Days 18–20).

### Non-Negotiable Constraints
- **JavaScript only:** Zero `.ts` or `.tsx` files.
- **No `npm install`:** Use only packages already installed in `package.json` (`react`, `react-dom`, `react-router-dom`, `lucide-react`, `date-fns`) plus Node's built-in `node:test` for unit tests.
- **Node ESM explicit `.js` imports:** All relative imports inside tested modules (`src/data/*.js`, `src/utils/*.js`, `src/services/*.js`) MUST include explicit `.js` extensions so `node --test tests/phase2a.test.mjs` runs offline without a bundler or extra packages.
- **No backend / no database:** All mutations persist to `mediqueue:v1:*` in browser `localStorage` via `storageService.js`.
- **Mentoring format:** Delivered in Step A–H format once approved.

---

## 2. Approaches Considered

| Approach | Summary | Tradeoffs | Decision |
|---|---|---|---|
| **1. Pure `utils/` Rules + Domain Services + Modal Workflows** | Put scheduling/conflict rules in `src/utils/`, persistence in `src/services/`, state sync in `AppContext.jsx`, and use `DoctorCard`, `AppointmentTable`, and accessible `Modal` flows inside `/patient/doctors` and `/patient/appointments`. | Clean separation of concerns, zero `localStorage` in UI, pure functions easily tested with `node --test`, and drops cleanly into Phase 2B/2C and future Supabase migration. | **Chosen** |
| **2. Multi-Page Wizard Booking** | Create dedicated routes per booking step (`/patient/book/:doctorId/date`, `/confirm`). | Extra route boilerplate and intermediate draft state without UX benefit over a focused `BookingModal`. | Rejected |
| **3. Rules Embedded in `AppContext.jsx`** | Place slot generation, validation, and conflict logic directly inside React Context callbacks. | Bloats `AppContext`, couples rules to React hooks, and makes Phase 2B/cloud migration harder. | Rejected |

---

## 3. Architecture, Routes & File Map

### Dependency Flow

```text
Pages (/patient, /patient/doctors, /patient/appointments)
   & Domain Components (DoctorCard, AppointmentTable, Modals)
          │
          ▼
   context/AppContext.jsx  (state + action wrappers returning { ok, data, error })
          │
          ▼
   services/{doctorService,patientService,appointmentService}.js
          │                        │
          ▼                        ▼
   services/storageService.js    utils/{appointmentRules,validation,dateHelpers}.js
          │
          ▼
   window.localStorage (mediqueue:v1:*)
```

### Phase 2A Files

| Action | Path | Responsibility |
|---|---|---|
| Modify | `src/data/seedData.js` | Expand `sched-1..5` `availableSlots` to full session slot lists (including seeded appointment times) so Reset Demo Data produces complete session templates |
| Modify | `src/services/storageService.js` | Add `readEntityCollection(storageKey, fallback, customStorage)` helper so domain services never read `localStorage` directly |
| Create | `src/utils/dateHelpers.js` | Local ISO date helpers, 14-day booking window bounds, display formatting, and past-slot-on-today checks |
| Create | `src/utils/validation.js` | Pure input validators (`isValidDateIso`, `isValidTimeSlot`, `validateBookingInput`, `validateRescheduleInput`) |
| Create | `src/utils/appointmentRules.js` | Hybrid slot calculation, explicit `availableSlots: []` override, conflict detection, and modification lock rules |
| Create | `src/services/doctorService.js` | `getDoctors`, `getDoctorById`, `getDepartments`, `searchDoctors` (search, specialty/department, availability, sorting) |
| Create | `src/services/patientService.js` | `getPatients`, `getPatientById`, `getPatientByUserId` |
| Create | `src/services/appointmentService.js` | `getAppointments`, `getAppointmentById`, `getPatientAppointments`, `getDoctorAppointments`, `createAppointment`, `cancelAppointment`, `rescheduleAppointment` |
| Create | `src/components/doctors/DoctorCard.jsx` | Reusable doctor summary card (`doctor`, `departmentName`, `onView`, `onBook`) |
| Create | `src/components/doctors/DoctorProfileModal.jsx` | Doctor profile details modal with department info, today's slot summary, and book CTA |
| Create | `src/components/appointments/AppointmentTable.jsx` | Responsive desktop table + mobile card list (`appointments`, `role`, `onView`, `onCancel`, `onReschedule`) |
| Create | `src/components/appointments/BookingModal.jsx` | Date + slot picker modal showing open/booked/past slots, inline errors, and booking confirmation |
| Create | `src/components/appointments/RescheduleModal.jsx` | Date + slot picker modal excluding current appointment ID from conflict checks |
| Create | `src/components/appointments/AppointmentDetailsModal.jsx` | Full appointment + token + doctor/department details modal |
| Modify | `src/context/AppContext.jsx` | Expose `bookAppointment`, `cancelAppointment`, `rescheduleAppointment` calling domain services and syncing state + errors |
| Modify | `src/components/layout/AppShell.jsx` | Use `NavLink` / pathname matching so `/patient`, `/patient/doctors`, and `/patient/appointments` highlight dynamically |
| Create | `src/pages/patient/DoctorDirectoryPage.jsx` | Route `/patient/doctors`: search, department filter, availability filter, sort, `DoctorCard` grid, modals |
| Create | `src/pages/patient/PatientAppointmentsPage.jsx` | Route `/patient/appointments`: status tabs, search, `AppointmentTable`, details/reschedule/cancel modals |
| Modify | `src/pages/patient/PatientDashboard.jsx` | Quick actions (`Find Doctors`, `My Appointments`), upcoming visits preview, and direct cancel/reschedule/details triggers |
| Modify | `src/App.jsx` | Add `/patient/doctors` and `/patient/appointments` inside `<RoleRoute allowedRoles={['patient']}>` |
| Create | `tests/phase2a.test.mjs` | Zero-dependency `node --test` suite covering slot derivation, leave override, past slots, duplicate/reschedule rules, and storage mutations |

---

## 4. Business Rules & Edge Cases

### 4.1 Hybrid Derived Slot Availability (`appointmentRules.js`)
- **Booking Window:** Today (`getTodayIso()`) through `today + 14 days` (inclusive). Dates before today or beyond +14 days yield zero open slots.
- **Default Clinic Slots:** `['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30']`.
- **Unavailable Doctor Rule:** If `!doctor || doctor.available === false` (e.g., `doc-4`), Doctor Directory keeps the card visible with an `"Unavailable"` (`INACTIVE`) badge and disabled booking action; slot calculation returns `0` open slots.
- **Explicit Leave Override Rule:** Look up `schedule = schedules.find(s => s.doctorId === doctor.id && s.date === date)`.
  - If `schedule` exists AND `Array.isArray(schedule.availableSlots) && schedule.availableSlots.length === 0`, treat the date as explicitly closed (`0` slots, `isClosedBySchedule: true`) and **do NOT fall back** to default clinic slots.
  - If `schedule` exists with non-empty `availableSlots`, compute `baseSlots` as the sorted, deduplicated union of `schedule.availableSlots` and all existing `appointments` times on that `doctorId + date` (including `CANCELLED` seeded appointments so cancelling an older Phase 1 LocalStorage booking frees the slot cleanly instead of hiding it).
  - If no `schedule` record exists for that date (and doctor is `available: true` within the 14-day window), use `DEFAULT_CLINIC_SLOTS`.
- **Seed Data Alignment (`seedData.js`):** Expand `sched-1` through `sched-5` in `seedData.js` so each seeded schedule lists the doctor's full session slots (`sched-1`: `09:00..12:00`, `sched-3`: `09:45, 10:30, 11:30, 12:00`, `sched-4`: `09:30, 10:00, 11:00, 11:30`, `sched-5`: `13:00, 14:00, 14:30, 15:00, 16:00`). (Existing browser `localStorage` refreshes these via **Reset Demo Data**.)
- **Past Slots on Today:** When `date === todayIso`, compare each slot (`HH:mm`) against the current local `Date` (`now`). Any slot whose `HH:mm` is `<=` current local time is marked `status: 'past'` and disabled/unselectable.
- **Active Slot Occupancy:** Slots occupied by any appointment with `doctorId === doctor.id`, `date === date`, and `status` in `['BOOKED', 'WAITING', 'CALLED', 'IN_CONSULTATION']` (excluding `excludeAppointmentId` during reschedule) are marked `status: 'booked'` and unselectable.
- **Slot Release on Cancel / Reschedule:** Because occupancy is computed dynamically from `appointments`, cancelling or changing a visit immediately frees the old slot without mutating `schedules`.

### 4.2 Duplicate, Conflict & Modification Rules
- **Doctor Conflict Check:** Reject booking/reschedule if any other active appointment (`id !== excludeAppointmentId`, `status` in `['BOOKED', 'WAITING', 'CALLED', 'IN_CONSULTATION']`) exists for the same `doctorId + date + time`.
- **Patient Double-Booking Check:** Reject booking/reschedule if any other active appointment (`id !== excludeAppointmentId`, `status` in `['BOOKED', 'WAITING', 'CALLED', 'IN_CONSULTATION']`) exists for the same `patientId + date + time`.
- **Status Modification Lock:** Cancelling or rescheduling is allowed only when `status` is `'BOOKED'`, `'WAITING'`, or `'CALLED'`. Appointments in `'COMPLETED'`, `'CANCELLED'`, or `'IN_CONSULTATION'` are strictly locked (`canModifyAppointment` returns `false`, and UI disables/hides those actions).
- **Queue Token Sync Rule (Explicit Choice):** Patient cancellation and rescheduling remain permitted for `'BOOKED'`, `'WAITING'`, and `'CALLED'` appointments (while `'COMPLETED'`, `'CANCELLED'`, and `'IN_CONSULTATION'` remain strictly locked). Whenever an appointment with a non-null `tokenId` is cancelled or rescheduled, `appointmentService` also updates the linked `QueueToken` in `mediqueue:v1:queue_tokens` to `status: 'CANCELLED'` (and on reschedule clears `appointment.tokenId = null` and sets `appointment.status = 'BOOKED'`), ensuring appointments and queue tokens never fall out of sync in Phase 2B.
- **Patient Notifications:** On `createAppointment` (`type: 'success'`), `cancelAppointment` (`type: 'warning'`), and `rescheduleAppointment` (`type: 'info'`), if `patient?.userId` is non-empty, append a `Notification` (`{ id, userId: patient.userId, title, message, type, isRead: false, createdAt }`) and persist `mediqueue:v1:notifications` (skipping safely for walk-in patients without `userId` or doctors without `User` accounts). If saving notifications fails, return the completed appointment action with `{ ok: true, ..., warning }` instead of failing the appointment update.

### 4.3 Service Return Contract & `AppContext` Sync
- Every mutating service (`createAppointment`, `cancelAppointment`, `rescheduleAppointment`) returns:
  - Success: `{ ok: true, data: appointment, appointments, queueTokens, notifications, warning: string | null }`
  - Failure (validation, conflict, or `storageService` quota/write error): `{ ok: false, error: '<clear message>' }`
- `AppContext` updates its React state slices **only when `result.ok === true`**. On `{ ok: false, error }`, `AppContext` leaves existing state untouched and returns `{ ok: false, error }` to the calling UI (plus sets `storageError` if it was a persistence failure, or `storageWarning` if `result.warning` is set).

---

## 5. UI / UX Behavior & Navigation

### `AppShell.jsx` Route Matching
- Replace static `item.active` styling in `ROLE_NAV_ITEMS` with React Router `<NavLink end={item.to === '/patient' || ...}>`:
  - `/patient` highlights `Patient Dashboard` (using `end` so `/patient/doctors` doesn't highlight `Patient Dashboard` simultaneously).
  - `/patient/doctors` highlights `Find Doctors`.
  - `/patient/appointments` highlights `My Appointments`.
- Non-patient Phase 2 links (Doctor, Receptionist, Admin) remain safely disabled with `"Phase 2"` badges until Days 11–17.

### `DoctorDirectoryPage` (`/patient/doctors`)
- Search bar (matches doctor `name` or `specialty`, case-insensitive).
- Department filter `<select>` populated from `departments` (`All Departments` + active departments).
- Availability filter (`All Doctors`, `Available Now`).
- Sort `<select>` (`Name (A–Z)`, `Experience (High to Low)`, `Fee (Low to High)`, `Fee (High to Low)`).
- Responsive grid of `DoctorCard`s (`1` col mobile, `2` col tablet, `3` col desktop), plus `EmptyState` with `"Reset Filters"` action when 0 doctors match.

### `PatientAppointmentsPage` (`/patient/appointments`)
- Summary filter tabs (`All`, `Upcoming`, `Completed`, `Cancelled`) with counts.
- `SearchBar` filtering by doctor name, specialty, date, or appointment ID.
- `AppointmentTable` showing doctor, department, date/time, queue token (if assigned), `StatusBadge`, and `View` / `Reschedule` / `Cancel` actions.
- Accessible `Modal`s for Appointment Details, Cancel Confirmation, and Reschedule.

---

## 6. Verification Plan (Phase 2A)

1. **Automated Unit Tests (`node --test tests/phase2a.test.mjs`):**
   - Explicit `availableSlots: []` leave override returns `0` slots (does not fall back to defaults).
   - Today's past time slots (`<= now`) are marked `'past'` and rejected by `createAppointment`.
   - Doctor slot conflict and patient double-booking conflict are both rejected.
   - Reschedule excludes the appointment's own ID from conflict checks (allowing keeping date while changing time, or moving back cleanly), and updates `status` to `'BOOKED'` while cancelling any old linked `QueueToken`.
   - `COMPLETED`, `CANCELLED`, and `IN_CONSULTATION` appointments cannot be cancelled or rescheduled.
   - Unavailable doctor (`available: false`) cannot be booked.
   - `QuotaExceededError` during `saveEntityCollection` returns `{ ok: false, error }` cleanly without corrupting state.
2. **Build, Lint & Pure JS Check:**
   - `npm run build` exits `0`.
   - `npm run lint` (`oxlint`) reports `0` warnings and `0` errors.
   - Zero `.ts` / `.tsx` / `tsconfig*.json` files.
3. **Browser Verification:**
   - Full Workflow 1 (Patient selects role -> Find Doctors -> Search/Filter/Sort -> View Profile -> Pick Date/Slot -> Confirm Booking -> Verify in My Appointments & reload persistence -> Attempt duplicate booking -> Reschedule -> Cancel -> test **Reset Demo Data** to load updated `seedData.js` full session schedules).

---

## 7. Decisions Left to the Builder
- Exact CSS grid column counts and copy inside modals/empty states while adhering to `MEDIQUEUE_SPEC.md` color tokens and radii.
- Exact sorting tie-breaker when two doctors have the same fee or experience (secondary sort by doctor `name`).
