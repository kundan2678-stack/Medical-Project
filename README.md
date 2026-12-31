# MediQueue — Smart Clinic Appointment & Queue Management System

MediQueue is a frontend-first, pure JavaScript healthcare clinic management web application built with **React**, **Vite**, **Tailwind CSS v4**, and browser **LocalStorage**. It digitizes outpatient appointment scheduling, live waiting-room queue tokens, doctor availability management, and clinic operations across four role-tailored interfaces.

> **Demo Notice:** MediQueue uses **fictional demonstration data only** persisted locally in your browser under `mediqueue:v1:*` keys. Role selection on `/login` is client-side demo switching—not production authentication, not cross-device synchronization, and not for real patient records or medical diagnosis.

---

## Key Features by Role

### 1. Patient (`/patient`, `/patient/doctors`, `/patient/appointments`)
- Browse, search, filter (by department & availability), and sort fictional doctors (`DoctorCard` + `DoctorProfileModal`).
- Book open slots across a 14-day window (`BookingModal` + `SlotPicker`) with automatic past-slot cutoffs, closed-day (`availableSlots: []`) leave handling, and duplicate-booking prevention for both doctor and patient.
- View upcoming, completed, and cancelled visits (`AppointmentTable`), inspect details, reschedule (`RescheduleModal`), or cancel modifiable appointments while keeping linked queue tokens synced.

### 2. Doctor (`/doctor`, `/doctor/schedule`, `/doctor/queue`)
- View live daily KPIs, consultation schedule (`Today`, `Upcoming`, `History` tabs), and a Tailwind CSS appointment status breakdown bar.
- Toggle profile availability and edit per-date `DoctorSchedule` slots or mark leave dates closed (`AvailabilityManager`) with non-destructive warnings listing affected active bookings.
- Advance today's ordered patient queue (`Call Next Patient`, `Start Consultation`, `Complete Consultation`).

### 3. Receptionist (`/receptionist`, `/receptionist/queue`, `/receptionist/walk-in`)
- Monitor daily clinic arrivals, checked-in counts, currently serving token, and next waiting patient.
- Check in today's `BOOKED` visits to generate unique sequential daily `QueueToken`s (`TOK-1xx`, `TOK-2xx`, etc.), while restricting check-in strictly to today's date.
- Register fictional walk-in patients (`isWalkIn: true`) with closed-day/unavailable-doctor guards and manage queue transitions (`Call Next`, `Start`, `Complete`, `Cancel`).

### 4. Clinic Administrator (`/admin`, `/admin/doctors`, `/admin/departments`, `/admin/analytics`)
- View clinic KPIs and live analytics (`Today`, `Last 7 Days`, `All Time`) with pure-React SVG/Tailwind charts (7-day trend, status distribution, department share, scheduled vs. walk-in split, and doctor workload).
- Create/edit fictional doctors and departments with duplicate checks, non-destructive disable warnings, and protected deletion guards.

---

## Tech Stack & Architecture

- **Frontend:** React 19 (JavaScript ES6+, zero TypeScript), Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), React Router (`react-router-dom`), `lucide-react`, `date-fns`.
- **State & Persistence:**
  - `src/context/AppContext.jsx` manages global state and hydrates synchronously from `src/services/storageService.js`.
  - All domain reads/writes pass through `src/services/` (`storageService.js`, `doctorService.js`, `patientService.js`, `departmentService.js`, `appointmentService.js`, `queueService.js`).
  - `readEntityCollectionResult` + per-record rollback helpers ensure failed or partial writes never wipe existing collections.
  - `src/hooks/useLocalStorage.js` is isolated strictly to UI preferences (`mediqueue:ui:sidebar_collapsed`).
- **Pure Business Rules (`src/utils/`):** `appointmentRules.js`, `queueRules.js`, `analyticsRules.js`, `validation.js`, and `dateHelpers.js`.
- **Testing & Linting:** Zero-install Node built-in `node --test` unit/integration suites (`tests/*.test.mjs`) and `oxlint`.

---

## Project Structure & Routes

```text
medical/
├── docs/MEDIQUEUE_SPEC.md          # Full product specification
├── public/_redirects               # Netlify SPA rewrite fallback
├── vercel.json                     # Vercel SPA rewrite fallback
├── src/
│   ├── components/
│   │   ├── admin/                  # ClinicCharts, DoctorFormModal, DepartmentFormModal
│   │   ├── appointments/           # AppointmentTable, SlotPicker, Booking/Reschedule/Details/Cancel modals
│   │   ├── common/                 # Button, DashboardCard, StatusBadge, Modal, EmptyState, SearchBar, FormInput, ErrorBoundary
│   │   ├── doctors/                # DoctorCard, DoctorProfileModal, AvailabilityManager, DoctorAppointmentDetailsModal
│   │   ├── layout/                 # PublicNavbar, Footer, AppShell, RoleRoute
│   │   └── queue/                  # QueueTokenList
│   ├── context/                    # AppContext.jsx, useApp.js
│   ├── data/                       # seedData.js (8-entity fictional dataset)
│   ├── hooks/                      # useCurrentDate.js, useLocalStorage.js
│   ├── pages/
│   │   ├── admin/                  # AdminDashboard, AdminDoctorsPage, AdminDepartmentsPage, AdminAnalyticsPage
│   │   ├── doctor/                 # DoctorDashboard, DoctorSchedulePage, DoctorQueuePage
│   │   ├── patient/                # PatientDashboard, DoctorDirectoryPage, PatientAppointmentsPage
│   │   ├── public/                 # LandingPage, DemoLoginPage, NotFoundPage
│   │   └── receptionist/           # ReceptionistDashboard, ReceptionistQueuePage, WalkInRegistrationPage
│   ├── services/                   # storageService, doctorService, patientService, departmentService, appointmentService, queueService
│   ├── utils/                      # appointmentRules, queueRules, analyticsRules, validation, dateHelpers
│   ├── App.jsx                     # Route-split BrowserRouter & RoleRoute configuration
│   ├── index.css                   # Tailwind CSS v4 @theme tokens & typography
│   └── main.jsx
└── tests/                          # phase2a.test.mjs, phase2b.test.mjs, phase2c.test.mjs
```

### Application Routes
- Public: `/`, `/login`, `*` (404 recovery)
- Patient: `/patient`, `/patient/doctors`, `/patient/appointments`
- Doctor: `/doctor`, `/doctor/schedule`, `/doctor/queue`
- Receptionist: `/receptionist`, `/receptionist/queue`, `/receptionist/walk-in`
- Admin: `/admin`, `/admin/doctors`, `/admin/departments`, `/admin/analytics`

---

## Local Setup & Commands

```powershell
# Install dependencies (Node.js 20.19+ or 22.12+ required by Vite 8)
npm install

# Start Vite development server
npm run dev

# Run all automated unit & service tests (Node built-in test runner)
npm test

# Lint with oxlint
npm run lint

# Build production bundle into dist/
npm run build
```

---

## Deployment (Vercel / Netlify)

MediQueue is a static SPA with client-side routes:
- **Vercel:** Included [vercel.json](vercel.json) rewrites all routes (`/(.*)`) to `/index.html`. Connect the repository with build command `npm run build` and output directory `dist`.
- **Netlify:** Included [public/_redirects](public/_redirects) rewrites `/* /index.html 200`. Use build command `npm run build` and publish directory `dist`.

---

## Future Backend / Supabase Migration Path

Because UI components only call `AppContext` and domain services (`doctorService`, `patientService`, `departmentService`, `appointmentService`, `queueService`), migrating to **Supabase / PostgreSQL** later requires swapping only `src/services/` internals (replacing `storageService.js` calls with Supabase queries, Supabase Auth, Row Level Security policies, and Realtime queue subscriptions) without rewriting React pages or UI primitives.
