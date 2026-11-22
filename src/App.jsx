import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { AttendanceProvider } from './context/AttendanceContext'
import { ToastProvider } from './components/ui/Toast'

// Auth pages
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'

// Intern pages
import InternLayout from './components/layout/InternLayout'
import InternHome from './pages/intern/InternHome'
import InternHistory from './pages/intern/InternHistory'
import InternProfile from './pages/intern/InternProfile'

// Admin pages
import AdminLayout from './components/layout/AdminLayout'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminInterns from './pages/admin/AdminInterns'
import AdminQrRegister from './pages/admin/AdminQrRegister'
import AdminAttendance from './pages/admin/AdminAttendance'
import AdminVerification from './pages/admin/AdminVerification'
import AdminSettings from './pages/admin/AdminSettings'
import AdminExport from './pages/admin/AdminExport'
import AdminImport from './pages/admin/AdminImport'

// PIC page
import PicHome from './pages/PicHome'

function ProtectedRoute({ children, allowedRoles }) {
  const { user, profile } = useAuth()
  if (!user || !profile) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    if (profile.role === 'admin') return <Navigate to="/admin" replace />
    if (profile.role === 'pic') return <Navigate to="/pic" replace />
    return <Navigate to="/intern" replace />
  }
  return children
}

function AppRoutes() {
  const { user, profile } = useAuth()

  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={
        user ? <Navigate to={profile?.role === 'admin' ? '/admin' : profile?.role === 'pic' ? '/pic' : '/intern'} replace /> : <LoginPage />
      } />
      <Route path="/register" element={
        user ? <Navigate to="/intern" replace /> : <RegisterPage />
      } />

      {/* Intern routes */}
      <Route path="/intern" element={
        <ProtectedRoute allowedRoles={['intern']}>
          <InternLayout><InternHome /></InternLayout>
        </ProtectedRoute>
      } />
      <Route path="/intern/history" element={
        <ProtectedRoute allowedRoles={['intern']}>
          <InternLayout><InternHistory /></InternLayout>
        </ProtectedRoute>
      } />
      <Route path="/intern/profile" element={
        <ProtectedRoute allowedRoles={['intern']}>
          <InternLayout><InternProfile /></InternLayout>
        </ProtectedRoute>
      } />

      {/* PIC routes */}
      <Route path="/pic" element={
        <ProtectedRoute allowedRoles={['pic']}>
          <PicHome />
        </ProtectedRoute>
      } />

      {/* Admin routes */}
      <Route path="/admin" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminLayout><AdminDashboard /></AdminLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/interns" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminLayout><AdminInterns /></AdminLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/qr-register" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminLayout><AdminQrRegister /></AdminLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/attendance" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminLayout><AdminAttendance /></AdminLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/verification" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminLayout><AdminVerification /></AdminLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/settings" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminLayout><AdminSettings /></AdminLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/export" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminLayout><AdminExport /></AdminLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/import" element={
        <ProtectedRoute allowedRoles={['admin']}>
          <AdminLayout><AdminImport /></AdminLayout>
        </ProtectedRoute>
      } />

      {/* Redirect root */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AttendanceProvider>
            <AppRoutes />
          </AttendanceProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
