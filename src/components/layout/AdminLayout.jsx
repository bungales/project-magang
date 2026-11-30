import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  Plane, LayoutDashboard, Users, QrCode, ClipboardList,
  ShieldCheck, Settings, Download, Upload, Moon, Sun, LogOut, Menu, X,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useAuthStore } from '../../store/useAuthStore'
import { useToast } from '../ui/Toast'

const navItems = [
  { to: '/admin',              icon: LayoutDashboard, label: 'Dashboard',      end: true },
  { to: '/admin/interns',      icon: Users,           label: 'Data Magang' },
  { to: '/admin/import',       icon: Upload,          label: 'Import Data' },
  { to: '/admin/qr-register',  icon: QrCode,          label: 'Registrasi QR' },
  { to: '/admin/attendance',   icon: ClipboardList,   label: 'Data Kehadiran' },
  { to: '/admin/verification', icon: ShieldCheck,     label: 'Verifikasi' },
  { to: '/admin/settings',     icon: Settings,        label: 'Pengaturan' },
  { to: '/admin/export',       icon: Download,        label: 'Export Excel' },
]

export default function AdminLayout({ children }) {
  const { profile, logout } = useAuth()
  const { darkMode, toggleDarkMode } = useAuthStore()
  const navigate = useNavigate()
  const toast = useToast()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = () => {
    logout()
    toast.info('Anda telah logout.')
    navigate('/login')
  }

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: 'var(--cornsilk)' }}>

      {/* Overlay mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          style={{ backgroundColor: 'rgba(61,42,20,0.45)' }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ────────────────────────────────────────── */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50 w-64 flex flex-col
          transition-transform duration-300 ease-in-out
          lg:relative lg:translate-x-0
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
        style={{
          backgroundColor: 'var(--beige)',
          borderRight: '1.5px solid var(--teagreen)',
        }}
      >
        {/* Logo */}
        <div
          className="h-16 flex items-center gap-3 px-5 shrink-0"
          style={{ borderBottom: '1.5px solid var(--teagreen)' }}
        >
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--teagreen)' }}
          >
            <Plane size={18} style={{ color: 'var(--text)' }} />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight" style={{ color: 'var(--text)' }}>
              INTERN-PASS
            </p>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>Admin Panel</p>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto lg:hidden p-1.5 rounded-lg transition-colors"
            style={{ color: 'var(--muted)' }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink
              key={to} to={to} end={end}
              onClick={() => setSidebarOpen(false)}
            >
              {({ isActive }) => (
                <div
                  className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer"
                  style={isActive
                    ? {
                        backgroundColor: 'var(--teagreen)',
                        color: 'var(--text)',
                        fontWeight: 700,
                      }
                    : {
                        color: 'var(--muted)',
                      }
                  }
                  onMouseEnter={e => { if (!isActive) e.currentTarget.style.backgroundColor = 'var(--cornsilk)' }}
                  onMouseLeave={e => { if (!isActive) e.currentTarget.style.backgroundColor = 'transparent' }}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                </div>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User + actions */}
        <div
          className="p-3 space-y-2 shrink-0"
          style={{ borderTop: '1.5px solid var(--teagreen)' }}
        >
          <div
            className="px-3 py-2.5 rounded-xl"
            style={{ backgroundColor: 'var(--cornsilk)' }}
          >
            <p className="text-sm font-bold truncate" style={{ color: 'var(--text)' }}>
              {profile?.name}
            </p>
            <p className="text-xs" style={{ color: 'var(--muted)' }}>Supervisor SDM</p>
          </div>
          <div className="flex gap-1">
            <button
              onClick={toggleDarkMode}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors"
              style={{ backgroundColor: 'var(--cornsilk)', color: 'var(--muted)' }}
            >
              {darkMode ? <Sun size={15} /> : <Moon size={15} />}
              {darkMode ? 'Terang' : 'Gelap'}
            </button>
            <button
              onClick={handleLogout}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors hover:bg-red-50"
              style={{ color: '#dc2626' }}
            >
              <LogOut size={15} /> Logout
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main area ──────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* Top bar */}
        <header
          className="h-16 flex items-center px-4 sm:px-6 gap-4 shrink-0"
          style={{
            backgroundColor: 'var(--beige)',
            borderBottom: '1.5px solid var(--teagreen)',
          }}
        >
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-xl transition-colors"
            style={{ backgroundColor: 'var(--teagreen)', color: 'var(--text)' }}
          >
            <Menu size={20} />
          </button>

          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold truncate" style={{ color: 'var(--text)' }}>
              Sultan Syarif Kasim II Airport
            </p>
            <p className="text-xs hidden sm:block" style={{ color: 'var(--muted)' }}>
              INTERN-PASS · Unit GAGS
            </p>
          </div>

          <button
            onClick={toggleDarkMode}
            className="hidden lg:flex p-2 rounded-xl transition-colors"
            style={{ backgroundColor: 'var(--cornsilk)', color: 'var(--muted)' }}
          >
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </header>

        {/* Page */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
