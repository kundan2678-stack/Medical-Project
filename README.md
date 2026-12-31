# MediQueue — Smart Clinic Appointment & Queue Management System

MediQueue is a pure JavaScript healthcare clinic management web application built with **React**, **Vite**, **Tailwind CSS v4**, and an **Express + MongoDB (Mongoose)** REST backend. It digitizes outpatient appointment scheduling, live waiting-room queue tokens, doctor availability management, and clinic operations across four role-tailored interfaces.

> **Demo Notice:** MediQueue uses **fictional demonstration data only** seeded into MongoDB (`users`, `departments`, `doctors`, `patients`, `appointments`, `queueTokens`, `notifications`). Only the selected demo user ID (`mediqueue:v1:current_user_id`) is stored locally in your browser so page refreshes stay signed into your active role. Role selection on `/login` is not production authentication.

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
- **Backend API & Database:** Express 5 (`server/app.js`, `server/routes/*`), Mongoose 9 (`server/models/*`), CORS, `dotenv`, with idempotent seeding and demo reset (`server/seed/seedDatabase.js`).
- **Frontend State & API Wiring:**
  - `vite.config.js` proxies `/api/*` requests during local development to `http://localhost:5000` (configurable via `VITE_API_TARGET`).
  - `src/services/apiClient.js` and `src/services/apiService.js` communicate with `/api/*` using `VITE_API_BASE_URL` (defaulting to `""` locally to use the Vite proxy).
  - `src/context/AppContext.jsx` hydrates asynchronously from `GET /api/bootstrap`, refreshes cleanly after every `/api/*` mutation, exposes loading + Retry recovery states if the backend is offline, and keeps only `mediqueue:v1:current_user_id` locally for demo-role continuity.
  - `src/services/storageService.js` and legacy sync helpers remain intact for offline unit test coverage alongside `src/hooks/useLocalStorage.js` (`mediqueue:ui:sidebar_collapsed`).
- **Pure Business Rules (`src/utils/`):** Shared by both React UI and Express routes: `appointmentRules.js`, `queueRules.js`, `analyticsRules.js`, `validation.js`, and `dateHelpers.js`.
- **Testing & Linting:** Zero-install Node built-in `node --test` suites (`tests/*.test.mjs`) and `oxlint`.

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

1. Copy `.env.example` to `.env` (gitignored) and configure your MongoDB URI (`MONGODB_URI`), `PORT=5000`, and `CORS_ORIGIN=http://localhost:5173`.
2. Start the backend and frontend in separate terminals:

```powershell
# Install dependencies (Node.js 20.19+ or 22.12+ required by Vite 8)
npm install

# Terminal 1: Start Express + MongoDB API server (http://localhost:5000)
npm run server:dev

# Terminal 2: Start Vite frontend dev server (http://localhost:5173, proxies /api -> :5000)
npm run dev
```

Additional commands:

```powershell
# Run Express backend without file watch
npm run server

# Run all automated unit, backend smoke, and API client tests
npm test

# Lint all frontend, backend, and test files with oxlint
npm run lint

# Build production frontend bundle into dist/
npm run build
```

For separated deployments (for example frontend on Vercel/Netlify and Express backend on Render/Railway), set `VITE_API_BASE_URL` at frontend build time to your deployed API origin (never put `MONGODB_URI` in any `VITE_*` variable), and configure `CORS_ORIGIN` on the Express server to allow your frontend origin.

---

## Deployment (Vercel / Netlify)

MediQueue is a static SPA with client-side routes:
- **Vercel:** Included [vercel.json](vercel.json) rewrites all routes (`/(.*)`) to `/index.html`. Connect the repository with build command `npm run build` and output directory `dist`.
- **Netlify:** Included [public/_redirects](public/_redirects) rewrites `/* /index.html 200`. Use build command `npm run build` and publish directory `dist`.

---

## Future Backend / Supabase Migration Path

Because UI components only call `AppContext` and domain services (`doctorService`, `patientService`, `departmentService`, `appointmentService`, `queueService`), migrating to **Supabase / PostgreSQL** later requires swapping only `src/services/` internals (replacing `storageService.js` calls with Supabase queries, Supabase Auth, Row Level Security policies, and Realtime queue subscriptions) without rewriting React pages or UI primitives.
