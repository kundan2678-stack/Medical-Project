import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import RoleRoute from './components/layout/RoleRoute'
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminDepartmentsPage from './pages/admin/AdminDepartmentsPage'
import AdminDoctorsPage from './pages/admin/AdminDoctorsPage'
import DoctorDashboard from './pages/doctor/DoctorDashboard'
import DoctorQueuePage from './pages/doctor/DoctorQueuePage'
import DoctorSchedulePage from './pages/doctor/DoctorSchedulePage'
import DoctorDirectoryPage from './pages/patient/DoctorDirectoryPage'
import PatientAppointmentsPage from './pages/patient/PatientAppointmentsPage'
import PatientDashboard from './pages/patient/PatientDashboard'
import DemoLoginPage from './pages/public/DemoLoginPage'
import LandingPage from './pages/public/LandingPage'
import NotFoundPage from './pages/public/NotFoundPage'
import ReceptionistDashboard from './pages/receptionist/ReceptionistDashboard'
import ReceptionistQueuePage from './pages/receptionist/ReceptionistQueuePage'
import WalkInRegistrationPage from './pages/receptionist/WalkInRegistrationPage'

function LandingRoute() {
  const navigate = useNavigate()
  return <LandingPage onNavigateLogin={() => navigate('/login')} />
}

function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <Routes>
          <Route path="/" element={<LandingRoute />} />
          <Route path="/login" element={<DemoLoginPage />} />
          <Route
            path="/patient"
            element={
              <RoleRoute allowedRoles={['patient']}>
                <PatientDashboard />
              </RoleRoute>
            }
          />
          <Route
            path="/patient/doctors"
            element={
              <RoleRoute allowedRoles={['patient']}>
                <DoctorDirectoryPage />
              </RoleRoute>
            }
          />
          <Route
            path="/patient/appointments"
            element={
              <RoleRoute allowedRoles={['patient']}>
                <PatientAppointmentsPage />
              </RoleRoute>
            }
          />
          <Route
            path="/doctor"
            element={
              <RoleRoute allowedRoles={['doctor']}>
                <DoctorDashboard />
              </RoleRoute>
            }
          />
          <Route
            path="/doctor/schedule"
            element={
              <RoleRoute allowedRoles={['doctor']}>
                <DoctorSchedulePage />
              </RoleRoute>
            }
          />
          <Route
            path="/doctor/queue"
            element={
              <RoleRoute allowedRoles={['doctor']}>
                <DoctorQueuePage />
              </RoleRoute>
            }
          />
          <Route
            path="/receptionist"
            element={
              <RoleRoute allowedRoles={['receptionist']}>
                <ReceptionistDashboard />
              </RoleRoute>
            }
          />
          <Route
            path="/receptionist/queue"
            element={
              <RoleRoute allowedRoles={['receptionist']}>
                <ReceptionistQueuePage />
              </RoleRoute>
            }
          />
          <Route
            path="/receptionist/walk-in"
            element={
              <RoleRoute allowedRoles={['receptionist']}>
                <WalkInRegistrationPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <RoleRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/doctors"
            element={
              <RoleRoute allowedRoles={['admin']}>
                <AdminDoctorsPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/departments"
            element={
              <RoleRoute allowedRoles={['admin']}>
                <AdminDepartmentsPage />
              </RoleRoute>
            }
          />
          <Route
            path="/admin/analytics"
            element={
              <RoleRoute allowedRoles={['admin']}>
                <AdminAnalyticsPage />
              </RoleRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AppProvider>
    </BrowserRouter>
  )
}

export default App
