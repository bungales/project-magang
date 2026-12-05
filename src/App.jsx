import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { AttendanceProvider } from './context/AttendanceContext'
import { ToastProvider } from './components/ui/Toast'

// Halaman awal (scan QR — tanpa login untuk peserta)
import ScanPage from './pages/ScanPage'

// Auth pages (hanya untuk admin)
import LoginPage from './pages/LoginPage'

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

function ProtectedAdminRoute({ children }) {
  const { user, profile } = useAuth()
  if (!user || !profile) return <Navigate to="/login" replace />
  if (profile.role !== 'admin') return <Navigate to="/" replace />
  return children
}

function AppRoutes() {
  const { user, profile } = useAuth()

  return (
    <Routes>
      {/* ── Halaman awal: scan QR (peserta, tanpa login) ── */}
      <Route path="/" element={<ScanPage />} />

      {/* ── Login hanya untuk admin ── */}
      <Route
        path="/login"
        element={
          user && profile?.role === 'admin'
            ? <Navigate to="/admin" replace />
            : <LoginPage />
        }
      />

      {/* ── Admin routes ── */}
      <Route path="/admin" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminDashboard /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/interns" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminInterns /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/qr-register" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminQrRegister /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/attendance" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminAttendance /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/verification" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminVerification /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/settings" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminSettings /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/export" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminExport /></AdminLayout>
        </ProtectedAdminRoute>
      } />
      <Route path="/admin/import" element={
        <ProtectedAdminRoute>
          <AdminLayout><AdminImport /></AdminLayout>
        </ProtectedAdminRoute>
      } />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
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
