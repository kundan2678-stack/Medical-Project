import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { ErrorBoundary } from './components/common'
import RoleRoute from './components/layout/RoleRoute'
import { AppProvider } from './context/AppContext'
import LandingPage from './pages/public/LandingPage'
import LoginPage from './pages/public/LoginPage'
import NotFoundPage from './pages/public/NotFoundPage'

const PatientDashboard = lazy(() => import('./pages/patient/PatientDashboard'))
const DoctorDirectoryPage = lazy(() => import('./pages/patient/DoctorDirectoryPage'))
const PatientAppointmentsPage = lazy(() => import('./pages/patient/PatientAppointmentsPage'))
const DoctorDashboard = lazy(() => import('./pages/doctor/DoctorDashboard'))
const DoctorSchedulePage = lazy(() => import('./pages/doctor/DoctorSchedulePage'))
const DoctorQueuePage = lazy(() => import('./pages/doctor/DoctorQueuePage'))
const ReceptionistDashboard = lazy(() => import('./pages/receptionist/ReceptionistDashboard'))
const ReceptionistQueuePage = lazy(() => import('./pages/receptionist/ReceptionistQueuePage'))
const WalkInRegistrationPage = lazy(() => import('./pages/receptionist/WalkInRegistrationPage'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminDoctorsPage = lazy(() => import('./pages/admin/AdminDoctorsPage'))
const AdminDepartmentsPage = lazy(() => import('./pages/admin/AdminDepartmentsPage'))
const AdminAnalyticsPage = lazy(() => import('./pages/admin/AdminAnalyticsPage'))
const AdminStaffPage = lazy(() => import('./pages/admin/AdminStaffPage'))
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'))

function PageLoadingFallback() {
  return (
    <div
      role="status"
      className="flex min-h-screen items-center justify-center bg-background text-text-muted"
    >
      <div className="flex items-center gap-2.5 rounded-card border border-border bg-surface px-5 py-3 text-sm font-medium shadow-card">
        <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
        <span>Loading MediQueue...</span>
      </div>
    </div>
  )
}

function LandingRoute() {
  const navigate = useNavigate()
  return <LandingPage onNavigateLogin={() => navigate('/login')} />
}

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppProvider>
          <Suspense fallback={<PageLoadingFallback />}>
            <Routes>
              <Route path="/" element={<LandingRoute />} />
              <Route path="/login" element={<LoginPage />} />
              <Route
                path="/patient"
                element={
                  <RoleRoute allowedRoles={['PATIENT']}>
                    <PatientDashboard />
                  </RoleRoute>
                }
              />
              <Route
                path="/patient/doctors"
                element={
                  <RoleRoute allowedRoles={['PATIENT']}>
                    <DoctorDirectoryPage />
                  </RoleRoute>
                }
              />
              <Route
                path="/patient/appointments"
                element={
                  <RoleRoute allowedRoles={['PATIENT']}>
                    <PatientAppointmentsPage />
                  </RoleRoute>
                }
              />
              <Route
                path="/doctor"
                element={
                  <RoleRoute allowedRoles={['DOCTOR']}>
                    <DoctorDashboard />
                  </RoleRoute>
                }
              />
              <Route
                path="/doctor/schedule"
                element={
                  <RoleRoute allowedRoles={['DOCTOR']}>
                    <DoctorSchedulePage />
                  </RoleRoute>
                }
              />
              <Route
                path="/doctor/queue"
                element={
                  <RoleRoute allowedRoles={['DOCTOR']}>
                    <DoctorQueuePage />
                  </RoleRoute>
                }
              />
              <Route
                path="/receptionist"
                element={
                  <RoleRoute allowedRoles={['RECEPTIONIST']}>
                    <ReceptionistDashboard />
                  </RoleRoute>
                }
              />
              <Route
                path="/receptionist/queue"
                element={
                  <RoleRoute allowedRoles={['RECEPTIONIST']}>
                    <ReceptionistQueuePage />
                  </RoleRoute>
                }
              />
              <Route
                path="/receptionist/walk-in"
                element={
                  <RoleRoute allowedRoles={['RECEPTIONIST']}>
                    <WalkInRegistrationPage />
                  </RoleRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <RoleRoute allowedRoles={['ADMIN']}>
                    <AdminDashboard />
                  </RoleRoute>
                }
              />
              <Route
                path="/admin/doctors"
                element={
                  <RoleRoute allowedRoles={['ADMIN']}>
                    <AdminDoctorsPage />
                  </RoleRoute>
                }
              />
              <Route
                path="/admin/departments"
                element={
                  <RoleRoute allowedRoles={['ADMIN']}>
                    <AdminDepartmentsPage />
                  </RoleRoute>
                }
              />
              <Route
                path="/admin/staff"
                element={
                  <RoleRoute allowedRoles={['ADMIN']}>
                    <AdminStaffPage />
                  </RoleRoute>
                }
              />
              <Route
                path="/admin/analytics"
                element={
                  <RoleRoute allowedRoles={['ADMIN']}>
                    <AdminAnalyticsPage />
                  </RoleRoute>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <RoleRoute allowedRoles={['ADMIN']}>
                    <AdminSettingsPage />
                  </RoleRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </AppProvider>
      </BrowserRouter>
    </ErrorBoundary>
  )
}

export default App
