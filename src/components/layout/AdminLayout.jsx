import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  Plane, LayoutDashboard, Users, QrCode, ClipboardList,
  ShieldCheck, Settings, Download, Upload, Moon, Sun, LogOut, Menu, X, ChevronRight
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useAuthStore } from '../../store/useAuthStore'
import { useToast } from '../ui/Toast'

const navItems = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/admin/interns', icon: Users, label: 'Data Magang' },
  { to: '/admin/import', icon: Upload, label: 'Import Data' },
  { to: '/admin/qr-register', icon: QrCode, label: 'Registrasi QR' },
  { to: '/admin/attendance', icon: ClipboardList, label: 'Data Kehadiran' },
  { to: '/admin/verification', icon: ShieldCheck, label: 'Verifikasi' },
  { to: '/admin/settings', icon: Settings, label: 'Pengaturan' },
  { to: '/admin/export', icon: Download, label: 'Export Excel' },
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
    <div className="flex h-screen bg-gray-50 dark:bg-gray-950 overflow-hidden">
      {/* Sidebar overlay (mobile) */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-700
        flex flex-col transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:relative lg:translate-x-0
      `}>
        {/* Logo */}
        <div className="h-16 flex items-center gap-3 px-5 border-b border-gray-100 dark:border-gray-700">
          <div className="w-9 h-9 bg-primary-500 rounded-xl flex items-center justify-center shrink-0">
            <Plane size={18} className="text-gray-900" />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900 dark:text-white leading-tight">INTERN-PASS</p>
            <p className="text-xs text-gray-400">Admin Panel</p>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto lg:hidden p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink key={to} to={to} end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User info + actions */}
        <div className="p-3 border-t border-gray-100 dark:border-gray-700 space-y-2">
          <div className="px-3 py-2">
            <p className="text-xs font-semibold text-gray-900 dark:text-white truncate">{profile?.name}</p>
            <p className="text-xs text-gray-400">Supervisor SDM</p>
          </div>
          <div className="flex gap-1">
            <button onClick={toggleDarkMode}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 text-xs transition-colors">
              {darkMode ? <Sun size={15} /> : <Moon size={15} />}
              {darkMode ? 'Light' : 'Dark'}
            </button>
            <button onClick={handleLogout}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 text-xs transition-colors">
              <LogOut size={15} /> Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="h-16 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-700 flex items-center px-4 sm:px-6 gap-4 shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500"
          >
            <Menu size={20} />
          </button>
          <div className="flex-1">
            <p className="text-sm font-semibold text-gray-900 dark:text-white">Sultan Syarif Kasim II Airport</p>
            <p className="text-xs text-gray-400 hidden sm:block">INTERN-PASS · Unit GAGS</p>
          </div>
          <button onClick={toggleDarkMode}
            className="hidden lg:flex p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400">
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
