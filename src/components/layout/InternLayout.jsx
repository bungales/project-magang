import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Plane, Home, ClipboardList, User, Moon, Sun, LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useAuthStore } from '../../store/useAuthStore'
import { useToast } from '../ui/Toast'

const navItems = [
  { to: '/intern', icon: Home, label: 'Beranda', end: true },
  { to: '/intern/history', icon: ClipboardList, label: 'Riwayat' },
  { to: '/intern/profile', icon: User, label: 'Profil' },
]

export default function InternLayout({ children }) {
  const { profile, logout } = useAuth()
  const { darkMode, toggleDarkMode } = useAuthStore()
  const navigate = useNavigate()
  const toast = useToast()
  const [mobileMenu, setMobileMenu] = useState(false)

  const handleLogout = () => {
    logout()
    toast.info('Anda telah logout.')
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Top navbar */}
      <header className="fixed top-0 left-0 right-0 z-30 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-700 shadow-sm">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
              <Plane size={16} className="text-gray-900" />
            </div>
            <div>
              
              <p className="text-sm font-bold text-gray-900 dark:text-white leading-tight">IPAS</p>
              <p className="text-xs text-gray-400 leading-tight hidden sm:block">Sistem Absensi Magang</p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button onClick={toggleDarkMode}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-gray-500 dark:text-gray-400">
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button onClick={handleLogout}
              className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-gray-500 hover:text-red-500 dark:text-gray-400 dark:hover:text-red-400">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="pt-14 pb-20 max-w-2xl mx-auto px-4 min-h-screen">
        {children}
      </main>

      {/* Bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-700 shadow-lg">
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center justify-around">
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-xl transition-all duration-200 min-w-0 ${
                  isActive
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'
                }`
              }>
              {({ isActive }) => (
                <>
                  <Icon size={20} strokeWidth={isActive ? 2.5 : 1.5} />
                  <span className="text-xs font-medium">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
