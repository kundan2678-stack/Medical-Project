# MediQueue — Smart Clinic Appointment & Queue Management System

MediQueue is a full-stack pure JavaScript outpatient clinic platform built with **React**, **Vite**, **Tailwind CSS v4**, **Express 5**, and **MongoDB (Mongoose 9)**. It manages appointment booking, front-desk check-ins, walk-in intake, live waiting-room queue tokens, doctor schedules, role-based access control, clinic branding settings, and operational analytics.

---

## Core Capabilities by Role

### 1. Patient (`/patient`, `/patient/doctors`, `/patient/appointments`)
- Self-register via `/login` (`Create Patient Account`) or sign in with existing credentials.
- Browse, search, filter, and sort clinic specialists (`DoctorDirectoryPage`, `DoctorProfileModal`).
- Book open slots across a 14-day window (`BookingModal` + `SlotPicker`) with past-slot cutoffs, explicit leave-date closures (`availableSlots: []`), and automatic conflict prevention.
- Manage own appointments (view details, reschedule, or cancel while automatically cancelling any linked queue token) and review **In-App Notifications**.

### 2. Doctor (`/doctor`, `/doctor/schedule`, `/doctor/queue`)
- View personal daily schedule metrics, consultation tabs (`Today`, `Upcoming`, `History`), and status distribution.
- Manage personal availability (`Set Available` / `Set Unavailable`) and per-date slot schedules (`AvailabilityManager`) with non-destructive active-appointment warnings.
- Advance today's patient queue (`Call Next Patient`, `Start Consultation`, `Complete Consultation`) strictly scoped to their own patients.

### 3. Receptionist (`/receptionist`, `/receptionist/queue`, `/receptionist/walk-in`)
- Monitor daily arrivals, waiting counts, and active tokens across clinic doctors.
- Check in today's `BOOKED` appointments to generate sequential doctor-scoped queue tokens (`TOK-###`).
- Register walk-in patients (`isWalkIn: true`) with closed-day / unavailable-doctor validation and manage consultation transitions.

### 4. Clinic Administrator (`/admin`, `/admin/doctors`, `/admin/departments`, `/admin/staff`, `/admin/analytics`, `/admin/settings`)
- View clinic KPIs and SVG/Tailwind charts across date ranges (`Today`, `Last 7 Days`, `All Time`).
- Create and manage clinic departments (`AdminDepartmentsPage`) and doctor profiles (`AdminDoctorsPage`) with duplicate checks and protected deletion guards.
- Provision real `DOCTOR` and `RECEPTIONIST` staff credentials and activate/deactivate accounts (`AdminStaffPage`).
- Configure clinic name, tagline, address, phone numbers, hours, privacy policy, and terms stored in MongoDB `ClinicSettings` (`AdminSettingsPage`), reflected dynamically across the footer, header, and sign-in screen.

---

## Authentication, Security & Notifications

- **Password & Token Security:** Passwords are validated for 8–72 UTF-8 bytes and hashed with `bcryptjs` (cost 10). Stateless `Authorization: Bearer <token>` JWTs are verified on every protected endpoint (`requireAuth`) and checked against active database users and roles (`requireRole`), with strict per-user ownership checks on patient appointments, doctor schedules/queues, and notifications.
- **Session Persistence:** Only the signed JWT is kept in browser `sessionStorage` (`mediqueue_auth_token`). Client UI preferences store only sidebar collapse state (`mediqueue:ui:sidebar_collapsed`).
- **In-App Notifications:** Appointment bookings, cancellations, reschedules, check-ins, and consultation transitions persist real `Notification` documents in MongoDB and appear in the header **In-App Notifications** bell. External SMS/email providers (e.g., AWS SES / SNS / Twilio) can be plugged into `server/utils/notifications.js` without changing route contracts.

---

## Project Structure

```text
medical/
├── server/
│   ├── config/             # db.js (Mongoose + replica-set txn / rollback), env.js
│   ├── middleware/         # auth.js (requireAuth, requireRole, ownership), errorHandler.js
│   ├── models/             # User, ClinicSettings, Department, Doctor, Patient, Appointment, QueueToken, Notification
│   ├── routes/             # auth, settingsRoutes, adminUsers, bootstrap, health, departments, doctors, appointments, queue, notifications, analytics
│   ├── scripts/            # createAdmin.js (`npm run create-admin`), seedDev.js (`npm run seed:dev`)
│   ├── services/           # settingsService.js, clinicDataService.js (role-scoped bootstrap)
│   ├── utils/              # auth.js, httpErrors.js, idGenerator.js, notifications.js
│   ├── app.js              # Express app factory
│   └── index.js            # Production/dev API entry point
├── src/
│   ├── components/         # admin, appointments, common, doctors, layout, queue UI components
│   ├── context/            # AppContext.jsx, useApp.js
│   ├── hooks/              # useCurrentDate.js, useLocalStorage.js
│   ├── pages/              # admin, doctor, patient, receptionist, public (LandingPage, LoginPage, NotFoundPage)
│   ├── services/           # apiClient.js, apiService.js, authStorage.js
│   ├── utils/              # Shared pure rules: appointmentRules, queueRules, analyticsRules, validation, dateHelpers, focusTrap
│   ├── App.jsx             # React Router + RoleRoute RBAC configuration
│   └── index.css           # Tailwind CSS v4 @theme tokens
├── tests/                  # Node built-in test suites (`npm test`)
├── public/_redirects       # Netlify SPA rewrite fallback
└── vercel.json             # Vercel SPA rewrite fallback
```

---

## Initial Setup & Commands

1. Copy `.env.example` to `.env` (gitignored) and configure `MONGODB_URI`, `JWT_SECRET` (at least 32 characters in production), and `CORS_ORIGIN`.
2. Install dependencies (`Node.js 20.19+` or `22.12+` required by Vite 8):

```powershell
npm install
```

3. Create your first **Clinic Administrator** account (reads `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` from `.env` / environment or `--name=`, `--email=`, `--password=` flags; refuses to overwrite an existing admin):

```powershell
npm run create-admin -- --name="Clinic Admin" --email="admin@yourclinic.org" --password="ReplaceWithStrongPassword"
```

4. Start the backend API and frontend dev server in separate terminals:

```powershell
# Terminal 1: Start Express + MongoDB API server (http://localhost:5000)
npm run server:dev

# Terminal 2: Start Vite frontend (http://localhost:5173, proxies /api -> :5000)
npm run dev
```

### Optional Development Seeding (Non-Production Only)
Startup (`npm run server` / `npm run server:dev`) **never** auto-seeds sample data. To populate sample records strictly in local development, set `DEV_SEED_PASSWORD` and pass `--confirm-dev-seed`:

```powershell
$env:DEV_SEED_PASSWORD="ReplaceDevPassword123"; npm run seed:dev -- --confirm-dev-seed
```

### Verification & Build Scripts

```powershell
npm test        # Run all Node test suites (rules, API client, server smoke, auth & RBAC)
npm run lint    # Run oxlint across frontend, server, and tests
npm run build   # Build frontend bundle into dist/
npm run server  # Run Express API in standard mode (production/staging)
```

---

## Deployment (AWS Amplify + Separate Express API)

1. **Backend API (`server/index.js`):**
   - Set `NODE_ENV=production`
   - Set `MONGODB_URI=<your MongoDB Atlas connection string>`
   - Set `JWT_SECRET=<cryptographically strong 32+ char secret>`
   - Set `CORS_ORIGIN=https://<your-amplify-domain>` (never `*`)
   - Run `npm run create-admin` once against your production database to provision your first Administrator.
2. **Frontend (`dist/` on AWS Amplify / Vercel / Netlify):**
   - Set build environment variable `VITE_API_BASE_URL=https://<your-api-domain>` (no trailing slash; **never** place `MONGODB_URI` or `JWT_SECRET` in any `VITE_*` variable).
   - Build command: `npm run build`, output directory: `dist`, and configure SPA rewrite rule `</^[^.]+$|\\.(?!(css|gif|ico|jpg|js|png|txt|svg|woff|woff2|ttf|map|json)$)([^.]+$)/>` -> `/index.html` (`200`) on Amplify (or use `vercel.json` / `public/_redirects`).
