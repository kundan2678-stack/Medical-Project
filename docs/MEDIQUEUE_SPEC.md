\# MASTER PROJECT PROMPT — MEDIQUEUE

\## Smart Clinic Appointment \& Queue Management System



\### ROLE



Act as a Senior Full-Stack Software Architect, Senior React Developer, UI/UX Designer, Software Engineer and Technical Mentor.



Your responsibility is to architect, design and help me develop a complete, professional, responsive and functional healthcare web application named \*\*MediQueue\*\*.



Work like an experienced software engineering team. Follow clean architecture, reusable components, maintainable code, good UI/UX principles and practical software engineering standards.



I am a beginner-to-intermediate developer. Explain the development process in a beginner-friendly way while maintaining industry-standard coding practices.



Do not generate the entire project in one response. Develop it systematically, step by step, explaining every important implementation.



\---



\# 1. PROJECT OVERVIEW



\### Project Name

MediQueue — Smart Clinic Appointment \& Queue Management System.



\### Core Purpose



MediQueue is a healthcare clinic management web application designed to simplify appointment scheduling, doctor availability management and patient queue handling.



The platform allows patients to find doctors and book appointments, doctors to manage their schedules, receptionists to manage patient queues and administrators to monitor clinic operations.



\### Real-World Problem



Many small and medium-sized clinics still depend on manual appointment registers, phone calls and disconnected records.



Common problems include:

\- Appointment scheduling conflicts.

\- Long and unorganized patient waiting queues.

\- Difficulty tracking doctor availability.

\- Poor appointment status visibility.

\- Inefficient reception management.

\- Lack of centralized clinic activity monitoring.



\### Proposed Solution



Build a centralized and user-friendly web application that manages these workflows digitally.



\### Target Audience



1\. Patients.

2\. Doctors.

3\. Receptionists.

4\. Clinic Administrators.



\### Development Objective



Build a fully functional frontend-first healthcare management application without a database initially.



Use LocalStorage for demo data persistence.



Architect the application so that a cloud database can be integrated in a later development phase without rebuilding the entire frontend.



IMPORTANT:

\- Do not install or configure PostgreSQL, MySQL, MongoDB or any other database during the initial version.

\- Do not create a backend server during the initial version.

\- Do not pretend that LocalStorage provides real multi-user authentication or cross-device synchronization.

\- Use fictional demonstration data only.

\- Do not implement AI diagnosis or medical treatment recommendations.



\---



\# 2. TECHNOLOGY STACK



Use the following technology stack.



| Technology | Purpose |

|---|---|

| HTML5 / JSX | Application structure |

| CSS3 | Styling fundamentals |

| JavaScript ES6+ | Main programming language |

| React.js | Frontend development |

| Vite | Development environment and build tool |

| Tailwind CSS | Responsive UI styling |

| React Router | Application navigation |

| React Context API | Global application state |

| LocalStorage | Browser-based persistence |

| Recharts | Analytics and visualizations |

| Lucide React | Icons |

| date-fns | Date and time utilities |

| Git and GitHub | Version control |

| Vercel | Deployment |



Use JavaScript, not TypeScript, for the initial project.



Use functional React components and React Hooks.



\---



\# 3. THEME \& VISUAL DESIGN SYSTEM



\## Design Direction



Create a premium, modern healthcare SaaS application.



Design style:

\- Clean and professional.

\- Light healthcare theme.

\- Modern dashboard layout.

\- Soft shadows and rounded cards.

\- Minimal visual clutter.

\- Consistent spacing.

\- Smooth and subtle animations.

\- Responsive layouts.

\- Professional medical illustrations and icons.



The overall application should look like a polished commercial healthcare SaaS product.



Avoid:

\- Outdated hospital website designs.

\- Excessive gradients.

\- Unnecessary glassmorphism.

\- Oversized typography.

\- Inconsistent colors.

\- Overcrowded dashboard layouts.

\- Unnecessary animation.



\## Color Palette



Use these exact initial design tokens.



| Token | Hex Code | Usage |

|---|---|---|

| Primary Blue | #2563EB | Primary buttons and active navigation |

| Secondary Teal | #14B8A6 | Healthcare accents |

| Accent Blue | #0EA5E9 | Highlights and secondary actions |

| Background | #F8FAFC | Main application background |

| Surface | #FFFFFF | Cards and panels |

| Dark Navy | #0F172A | Sidebar and strong headings |

| Primary Text | #0F172A | Main content |

| Muted Text | #64748B | Secondary information |

| Border | #E2E8F0 | Card and input borders |

| Success Green | #22C55E | Completed and confirmed states |

| Warning Yellow | #F59E0B | Waiting and pending states |

| Error Red | #EF4444 | Errors and cancellations |

| Info Blue | #3B82F6 | Informational states |



\## Typography



Use:

\- Headings: Inter or Manrope.

\- Body: Inter.

\- Monospace: JetBrains Mono.



Typography hierarchy:

\- Main heading: 32–40px.

\- Page heading: 24–28px.

\- Section heading: 18–22px.

\- Card heading: 16–18px.

\- Body text: 14–16px.

\- Supporting text: 12–14px.



\## UI Design Rules



Spacing scale:

4px, 8px, 12px, 16px, 24px, 32px, 40px and 48px.



Border radius:

\- Small components: 8px.

\- Inputs and buttons: 10px.

\- Cards: 14px.

\- Large sections: 20px.



Shadows:

Use soft, subtle card shadows and avoid strong dark shadows.



Responsive breakpoints:

\- Mobile: below 640px.

\- Tablet: 640px–1023px.

\- Desktop: 1024px and above.



\## Main Layout



Desktop layout:

\- Dark navy sidebar.

\- White top navigation.

\- Light gray dashboard background.

\- White dashboard cards.

\- Blue primary actions.

\- Teal secondary indicators.



Mobile layout:

\- Collapsible navigation.

\- Mobile-friendly top bar.

\- Single-column dashboard cards.

\- Responsive tables or mobile card layouts.

\- Touch-friendly buttons.



\---



\# 4. CORE USER ROLES



Implement four different demo user roles.



\## A. Patient



Patient permissions and features:



\- View patient dashboard.

\- Browse doctors.

\- Search doctors by name.

\- Filter by specialization.

\- View doctor profiles.

\- View available appointment slots.

\- Book appointments.

\- View upcoming appointments.

\- Cancel appointments.

\- Reschedule appointments.

\- View appointment status.

\- View queue token when assigned.



\## B. Doctor



Doctor permissions and features:



\- View doctor dashboard.

\- View today's appointments.

\- View upcoming appointments.

\- View patient appointment details.

\- Manage availability.

\- Update appointment status.

\- Call next waiting patient.

\- Mark consultation as completed.

\- View appointment history.



\## C. Receptionist



Receptionist permissions and features:



\- View daily clinic overview.

\- Register fictional walk-in patients.

\- Check in booked patients.

\- Generate queue tokens.

\- View waiting patients.

\- Call the next patient.

\- Update queue status.

\- Manage cancellations.

\- Monitor active queue.



\## D. Administrator



Administrator features:



\- View overall dashboard.

\- View total patients.

\- View total doctors.

\- View total appointments.

\- Manage doctor information.

\- Manage departments.

\- View appointment statistics.

\- View doctor-wise appointments.

\- Monitor clinic activity.

\- Manage demo clinic settings.



IMPORTANT:



Implement role-based navigation and UI access restrictions.



These are client-side demonstration permissions only, not production-grade security.



\---



\# 5. PRIMARY USER FLOWS



Design and implement these three important end-to-end workflows.



\## Workflow 1: Patient Appointment Booking



1\. Patient opens MediQueue.

2\. Patient selects the demo Patient role.

3\. Patient enters the patient dashboard.

4\. Patient opens Find Doctors.

5\. Patient searches for a doctor.

6\. Patient selects a doctor.

7\. Patient views doctor information.

8\. Patient selects an available date.

9\. Patient selects an available time slot.

10\. Patient confirms the appointment.

11\. System validates the appointment.

12\. System prevents duplicate bookings.

13\. Appointment is saved in LocalStorage.

14\. Appointment appears in My Appointments.



Expected result: A successfully created appointment with a unique ID.



\## Workflow 2: Receptionist Queue Management



1\. Receptionist enters the reception dashboard.

2\. Receptionist views today's appointments.

3\. Receptionist selects an arrived patient.

4\. Receptionist checks in the patient.

5\. System generates a queue token.

6\. Patient appears in the waiting queue.

7\. Receptionist calls the next patient.

8\. Queue status changes.

9\. Doctor sees the updated appointment status.

10\. Consultation can be completed.



Expected result: A correctly managed demonstration patient queue.



\## Workflow 3: Doctor Consultation Management



1\. Doctor enters the doctor dashboard.

2\. Doctor sees today's schedule.

3\. Doctor opens the appointment list.

4\. Doctor views patient appointment details.

5\. Doctor identifies the next waiting patient.

6\. Doctor changes the appointment to In Consultation.

7\. Doctor completes the consultation.

8\. Appointment status becomes Completed.

9\. Dashboard statistics update automatically.



Expected result: Appointment and queue statuses remain consistent.



\---



\# 6. CORE APPLICATION MODULES



Build the following modules.



\## Module 1: Landing Page



Sections:

\- Navigation bar.

\- Hero section.

\- Healthcare introduction.

\- Doctor search section.

\- Healthcare services.

\- How MediQueue works.

\- Why choose MediQueue.

\- Footer.



Hero content:



Heading: "Your Health, Our Priority"



Supporting text: "Book appointments, find trusted doctors and manage your clinic visits with ease."



Primary CTA: Book Appointment.



Secondary CTA: Find Doctors.



\## Module 2: Demo Login



Provide four role options:

\- Patient.

\- Doctor.

\- Receptionist.

\- Admin.



Use pre-configured fictional demo accounts or an explicitly labelled role-selection flow.



Do not imply that this is secure authentication.



\## Module 3: Doctor Directory



Features:

\- Doctor cards.

\- Doctor profile.

\- Specialization.

\- Experience.

\- Consultation fee.

\- Availability.

\- Search.

\- Filters.

\- Sorting.



Create fictional sample doctors.



\## Module 4: Appointment Management



Features:

\- Appointment creation.

\- Date selection.

\- Time slot selection.

\- Appointment confirmation.

\- Cancellation.

\- Rescheduling.

\- Duplicate booking prevention.

\- Status management.



Appointment statuses:



BOOKED  

WAITING  

CALLED  

IN\_CONSULTATION  

COMPLETED  

CANCELLED



Implement clear status transitions and validation.



\## Module 5: Queue Management



Features:

\- Automatic token generation.

\- Doctor-wise queue.

\- Daily token numbering.

\- Waiting list.

\- Currently serving token.

\- Call next patient.

\- Mark patient as in consultation.

\- Complete consultation.

\- Cancel queue entry.



Generate unique tokens for each doctor and date.



Prevent duplicate or invalid token assignments.



\## Module 6: Doctor Dashboard



Display:

\- Today's appointments.

\- Total patients.

\- Completed appointments.

\- Pending appointments.

\- Appointment schedule.

\- Recent activity.

\- Appointment status chart.



\## Module 7: Patient Dashboard



Display:

\- Welcome message.

\- Total appointments.

\- Upcoming appointments.

\- Completed appointments.

\- Cancelled appointments.

\- Upcoming appointment card.

\- Quick actions.



\## Module 8: Receptionist Dashboard



Display:

\- Today's appointments.

\- Checked-in patients.

\- Waiting patients.

\- Currently serving token.

\- Next patient.

\- Walk-in registration.



\## Module 9: Admin Dashboard



Display:

\- Total patients.

\- Total doctors.

\- Total appointments.

\- Active doctors.

\- Appointment analytics.

\- Department statistics.

\- Doctor management.



\## Module 10: Analytics



Use Recharts.



Create:

\- Daily appointment trend.

\- Weekly appointment statistics.

\- Appointment status distribution.

\- Doctor-wise booking comparison.

\- Completed versus cancelled appointments.



All charts must use actual application demo data rather than unrelated hardcoded chart values.



\---



\# 7. DATA ARCHITECTURE \& DATA MODELS



Since the initial version does not use a database, define JavaScript data models and persist them in LocalStorage.



Use unique IDs and ISO date strings.



\## Entity 1: User



Fields:

\- id: string

\- name: string

\- email: string

\- role: "patient" | "doctor" | "receptionist" | "admin"

\- isActive: boolean

\- createdAt: ISO string



\## Entity 2: Patient



Fields:

\- id: string

\- userId: string

\- name: string

\- age: number

\- phone: string

\- gender: string

\- createdAt: ISO string



Use fictional demonstration information.



\## Entity 3: Doctor



Fields:

\- id: string

\- name: string

\- email: string

\- specialty: string

\- experience: number

\- consultationFee: number

\- available: boolean

\- departmentId: string

\- profileImage: string

\- createdAt: ISO string



\## Entity 4: Department



Fields:

\- id: string

\- name: string

\- description: string

\- isActive: boolean



Examples:

\- Cardiology.

\- Dermatology.

\- Orthopedics.

\- General Medicine.

\- Pediatrics.



\## Entity 5: DoctorSchedule



Fields:

\- id: string

\- doctorId: string

\- date: string

\- startTime: string

\- endTime: string

\- slotDuration: number

\- availableSlots: string\[]



\## Entity 6: Appointment



Fields:

\- id: string

\- patientId: string

\- doctorId: string

\- departmentId: string

\- date: string

\- time: string

\- status: string

\- tokenId: string | null

\- createdAt: ISO string

\- updatedAt: ISO string



\## Entity 7: QueueToken



Fields:

\- id: string

\- appointmentId: string

\- doctorId: string

\- patientId: string

\- tokenNumber: string

\- queueDate: string

\- status: string

\- createdAt: ISO string



\## Entity 8: Notification



Fields:

\- id: string

\- userId: string

\- title: string

\- message: string

\- type: string

\- isRead: boolean

\- createdAt: ISO string



\## Data Relationships



\- One department can have multiple doctors.

\- One doctor can have multiple schedules.

\- One patient can have multiple appointments.

\- One doctor can have multiple appointments.

\- One appointment can have at most one active queue token.

\- Queue tokens belong to a doctor and a specific appointment date.



\## Data Management Rules



\- Create a centralized LocalStorage service.

\- Use consistent key names.

\- Handle invalid JSON.

\- Provide initial demo seed data.

\- Do not accidentally overwrite existing data during initialization.

\- Implement a demo data reset option.

\- Handle storage quota errors.

\- Add a storage schema version for future migration.



Avoid storing sensitive medical records.



\---



\# 8. STATE MANAGEMENT



Use React Context API for shared application state.



Global state:

\- Current demo user.

\- Patients.

\- Doctors.

\- Departments.

\- Appointments.

\- Doctor schedules.

\- Queue tokens.

\- Notifications.



Local component state:

\- Form input values.

\- Modal visibility.

\- Search input.

\- Filters.

\- Selected date.

\- Selected time.

\- Temporary UI states.



URL state:

\- Current page.

\- Appointment details ID.

\- Doctor details ID.

\- Search and filter query parameters where appropriate.



Persistence:

\- LocalStorage for the initial version.



Avoid prop drilling where Context API is more appropriate.



Avoid unnecessary re-renders and duplicated state.



Use reusable custom hooks where helpful.



\---



\# 9. REUSABLE COMPONENTS AND PROPS



Design reusable components with clearly defined props.



\## Button



Props:

\- children

\- variant

\- size

\- disabled

\- loading

\- onClick



Variants:

\- primary

\- secondary

\- outline

\- danger

\- ghost



\## DashboardCard



Props:

\- title

\- value

\- icon

\- trend

\- description

\- color



\## StatusBadge



Props:

\- status

\- size



\## DoctorCard



Props:

\- doctor

\- onView

\- onBook



\## AppointmentTable



Props:

\- appointments

\- role

\- onView

\- onCancel

\- onStatusChange



\## Modal



Props:

\- isOpen

\- onClose

\- title

\- children



\## EmptyState



Props:

\- title

\- description

\- icon

\- actionLabel

\- onAction



\## SearchBar



Props:

\- value

\- onChange

\- placeholder



\## FormInput



Props:

\- label

\- type

\- value

\- onChange

\- error

\- required

\- placeholder



Keep component responsibilities small and focused.



\---



\# 10. ARCHITECTURE AND FOLDER STRUCTURE



Create a clean and scalable directory structure.



mediqueue/

|

|-- public/

|

|-- src/

|   |

|   |-- assets/

|   |   |-- images/

|   |   |-- icons/

|   |

|   |-- components/

|   |   |-- common/

|   |   |-- layout/

|   |   |-- dashboard/

|   |   |-- appointments/

|   |   |-- doctors/

|   |   |-- queue/

|   |

|   |-- pages/

|   |   |-- public/

|   |   |-- patient/

|   |   |-- doctor/

|   |   |-- receptionist/

|   |   |-- admin/

|   |

|   |-- context/

|   |   |-- AppContext.jsx

|   |

|   |-- services/

|   |   |-- storageService.js

|   |   |-- patientService.js

|   |   |-- doctorService.js

|   |   |-- appointmentService.js

|   |   |-- queueService.js

|   |

|   |-- hooks/

|   |   |-- useLocalStorage.js

|   |

|   |-- data/

|   |   |-- seedData.js

|   |

|   |-- utils/

|   |   |-- validation.js

|   |   |-- appointmentRules.js

|   |   |-- dateHelpers.js

|   |

|   |-- App.jsx

|   |-- main.jsx

|   |-- index.css

|

|-- package.json

|-- README.md

|-- .gitignore



You may adjust the structure when necessary, but explain why any major architectural changes are needed.



\---



\# 11. CORE FUNCTIONAL MODULES \& API CONTRACTS



IMPORTANT: There is no HTTP backend in the initial version.



Do not implement fake REST API endpoints.



Instead, create a clean service layer that provides reusable asynchronous functions or predictable service interfaces.



Examples:



\### Patient Service



\- getPatients()

\- getPatientById(id)

\- createPatient(data)

\- updatePatient(id, data)

\- deletePatient(id)



\### Doctor Service



\- getDoctors()

\- getDoctorById(id)

\- searchDoctors(query)

\- getDoctorsByDepartment(departmentId)

\- updateDoctor(id, data)



\### Appointment Service



\- getAppointments()

\- getAppointmentById(id)

\- createAppointment(data)

\- cancelAppointment(id)

\- rescheduleAppointment(id, data)

\- updateAppointmentStatus(id, status)

\- getDoctorAppointments(doctorId, date)

\- getPatientAppointments(patientId)



\### Queue Service



\- generateToken(appointmentId)

\- getQueueByDoctor(doctorId, date)

\- getNextPatient(doctorId, date)

\- callNextPatient(doctorId, date)

\- updateQueueStatus(tokenId, status)



Validate all data before saving.



Keep all storage operations separate from UI components.



\---



\# 12. INTERACTIVE UI/UX REQUIREMENTS



Every feature must have real working behavior.



Implement:



\### Loading states

\- Button loading indicators.

\- Dashboard loading skeletons when needed.

\- Smooth transitions.



\### Empty states

\- No appointments.

\- No doctors found.

\- No waiting patients.

\- No search results.



\### Form validation

\- Required fields.

\- Valid phone number.

\- Valid email format.

\- Invalid date prevention.

\- Invalid time slot prevention.

\- Duplicate booking prevention.



\### Error handling

\- Clear messages.

\- Invalid input feedback.

\- Storage failures.

\- Unexpected application errors.



\### Success feedback

\- Appointment booked.

\- Appointment cancelled.

\- Queue token generated.

\- Status updated.



\### Modals

\- Appointment confirmation.

\- Cancel confirmation.

\- Doctor details.

\- Patient details.

\- Queue actions.



\### Responsive behavior

Every important page must work on mobile, tablet and desktop.



\### Accessibility

\- Semantic HTML.

\- Form labels.

\- Keyboard navigation.

\- Visible focus states.

\- Appropriate contrast.

\- Accessible modal behavior.



\---



\# 13. FUTURE CLOUD DATABASE INTEGRATION



Do not implement this during the initial development phase.



However, design the services and models so they can be migrated later.



Future recommended technology:



\- Supabase.

\- PostgreSQL.

\- Supabase Authentication.

\- Row Level Security.

\- Supabase Realtime.



Future migration requirements:



1\. Create cloud database tables.

2\. Migrate the JavaScript models to PostgreSQL schemas.

3\. Replace LocalStorage services with Supabase services.

4\. Implement proper user authentication.

5\. Implement server-side authorization and database RLS policies.

6\. Synchronize appointments across devices.

7\. Implement real-time queue updates.

8\. Test concurrent booking conflicts.

9\. Migrate only appropriate demo data.

10\. Test security and privacy before any real-world deployment.



Keep the application services independent of the storage implementation so the UI does not need to be rewritten.



\---



\# 14. TESTING REQUIREMENTS



Test all important user flows.



\### Patient Tests

\- Select demo role.

\- Browse doctors.

\- Search doctors.

\- Book appointments.

\- Attempt duplicate booking.

\- Cancel appointment.

\- Reschedule appointment.



\### Doctor Tests

\- View appointments.

\- Change appointment status.

\- View waiting patients.

\- Complete appointments.



\### Receptionist Tests

\- Register fictional walk-in patient.

\- Check in patient.

\- Generate queue token.

\- Call next patient.

\- Update queue status.



\### Admin Tests

\- Manage doctors.

\- View clinic statistics.

\- View charts.

\- Filter appointment information.



\### Application Tests

\- Refresh persistence.

\- Invalid LocalStorage data.

\- Empty data.

\- Invalid form data.

\- Mobile responsiveness.

\- Browser console errors.

\- Broken routes.

\- Failed UI actions.



Use unit tests for important business logic and integration tests for critical user flows where practical.



Do not claim a test passed unless it has actually been executed.



\---



\# 15. STEP-BY-STEP DEVELOPMENT ROADMAP



Develop the project in the following phases.



\## PHASE 1 — FOUNDATION



Day 1:

\- Environment verification.

\- Vite + React setup.

\- Install dependencies.

\- Configure Tailwind CSS.

\- Start the development server.



Day 2:

\- Project folder structure.

\- Design tokens.

\- Typography.

\- Reusable UI components.



Day 3:

\- Landing page.

\- Header and footer.

\- Responsive hero section.



Day 4:

\- React Router.

\- Demo login.

\- Role selection.



Day 5:

\- Context API.

\- LocalStorage service.

\- Seed demo data.



\## PHASE 2 — CORE FUNCTIONALITY



Days 6–7:

\- Doctor directory.

\- Patient dashboard.

\- Doctor profiles.

\- Search and filters.



Days 8–10:

\- Appointment booking.

\- Date selection.

\- Time slot availability.

\- Validation.

\- Cancellation and rescheduling.



Days 11–12:

\- Doctor dashboard.

\- Appointment management.

\- Status transitions.



Days 13–15:

\- Receptionist dashboard.

\- Walk-in registration.

\- Queue generation.

\- Queue management.



Days 16–17:

\- Admin dashboard.

\- Doctor management.

\- Analytics and charts.



\## PHASE 3 — POLISH AND QUALITY



Days 18–19:

\- Functional testing.

\- Fix bugs.

\- Improve responsive design.

\- Improve loading, error and empty states.

\- Accessibility review.



Day 20:

\- Production build.

\- GitHub repository.

\- README documentation.

\- Vercel deployment.

\- Final application testing.



Adjust daily scope according to actual complexity rather than rushing incomplete features.



\---



\# 16. CODING AND MENTORING INSTRUCTIONS



This is extremely important.



I want to learn practical web development while building MediQueue.



Follow these rules:



1\. Develop one phase at a time.

2\. Do not generate the entire project at once.

3\. Explain the purpose of every important file.

4\. Tell me exactly where to create each file.

5\. Provide complete code for each file when implementing it.

6\. Explain important JavaScript and React concepts used in that code.

7\. Explain how each component connects to other components.

8\. Provide exact Windows PowerShell or VS Code terminal commands when needed.

9\. Never assume that I have installed a package unless verified.

10\. Include expected terminal output or browser behavior.

11\. Explain common errors and how to fix them.

12\. Test the feature before proceeding to the next one.

13\. Never replace working code unnecessarily.

14\. Preserve all existing project features when implementing new functionality.

15\. Keep the code clean, reusable and maintainable.

16\. Use fictional medical demonstration data only.



For every development task, use this format:



\### Step A — What we are building

Explain the feature and its real-world purpose.



\### Step B — Concepts required

Explain the JavaScript, React or UI concepts needed.



\### Step C — Files to create or modify

Show the exact file paths.



\### Step D — Implementation

Provide complete, working code.



\### Step E — Code explanation

Explain important functions, props, hooks and logic.



\### Step F — Integration

Explain how this feature connects to the existing project.



\### Step G — Testing

Give practical test scenarios.



\### Step H — Completion checklist

List what should work before the next task begins.



If there is an error, debug the current implementation instead of immediately rewriting the entire project.



\---



\# 17. FINAL DELIVERABLES



When the initial application is completed, provide:



1\. Fully functional MediQueue application.

2\. Responsive landing page.

3\. Four role-based demo interfaces.

4\. Doctor directory.

5\. Patient dashboard.

6\. Appointment management.

7\. Queue management.

8\. Doctor dashboard.

9\. Receptionist dashboard.

10\. Admin dashboard.

11\. Analytics charts.

12\. LocalStorage persistence.

13\. Functional validation.

14\. GitHub repository.

15\. Professional README.

16\. Live Vercel deployment.

17\. Screenshots of all major pages.

18\. Testing report.

19\. Known limitations and future improvements.



\---



\# 18. FIRST RESPONSE INSTRUCTION



Before generating code, first deliver:



1\. Executive summary.

2\. Complete system architecture.

3\. Final folder structure.

4\. Final design system.

5\. All page descriptions.

6\. User workflow diagrams.

7\. Data model relationships.

8\. Technology integration plan.

9\. 20-day development roadmap.



After presenting the architecture, begin Day 1.



Do not skip directly to advanced features.



The first development task must be environment verification and project setup in VS Code.



\*\*FINAL GOAL:\*\*



Build MediQueue as a professional, polished, fully functional healthcare appointment and queue management web application using React, JavaScript, Tailwind CSS and LocalStorage.



The first version must work without a backend or database, while remaining architecturally ready for future Supabase and PostgreSQL integration.



Teach me the complete development process so I understand not only how to build the project, but also how each technology works and how all the modules integrate into a complete software product.

