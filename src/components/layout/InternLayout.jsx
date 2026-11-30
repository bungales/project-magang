import { NavLink, useNavigate } from 'react-router-dom'
import { Plane, Home, ClipboardList, User, Moon, Sun, LogOut } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useAuthStore } from '../../store/useAuthStore'
import { useToast } from '../ui/Toast'

const navItems = [
  { to: '/intern',         icon: Home,          label: 'Beranda', end: true },
  { to: '/intern/history', icon: ClipboardList, label: 'Riwayat' },
  { to: '/intern/profile', icon: User,          label: 'Profil' },
]

export default function InternLayout({ children }) {
  const { logout } = useAuth()
  const { darkMode, toggleDarkMode } = useAuthStore()
  const navigate = useNavigate()
  const toast = useToast()

  const handleLogout = () => {
    logout()
    toast.info('Anda telah logout.')
    navigate('/login')
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--cornsilk)' }}>

      {/* Top navbar */}
      <header
        className="fixed top-0 left-0 right-0 z-30 shadow-sm"
        style={{
          backgroundColor: 'var(--beige)',
          borderBottom: '1.5px solid var(--teagreen)',
        }}
      >
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: 'var(--teagreen)' }}
            >
              <Plane size={16} style={{ color: 'var(--text)' }} />
            </div>
            <div>
              <p className="text-sm font-bold leading-tight" style={{ color: 'var(--text)' }}>
                INTERN-PASS
              </p>
              <p className="text-xs leading-tight hidden sm:block" style={{ color: 'var(--muted)' }}>
                Unit GAGS · SSK II
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={toggleDarkMode}
              className="p-2 rounded-xl transition-colors"
              style={{ backgroundColor: 'var(--cornsilk)', color: 'var(--muted)' }}
            >
              {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              onClick={handleLogout}
              className="p-2 rounded-xl transition-colors"
              style={{ color: '#dc2626' }}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </header>

      {/* Page */}
      <main className="pt-14 pb-20 max-w-2xl mx-auto px-4 min-h-screen">
        {children}
      </main>

      {/* Bottom nav */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 shadow-lg"
        style={{
          backgroundColor: 'var(--beige)',
          borderTop: '1.5px solid var(--teagreen)',
        }}
      >
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center justify-around">
          {navItems.map(({ to, icon: Icon, label, end }) => (
            <NavLink key={to} to={to} end={end}>
              {({ isActive }) => (
                <div className="flex flex-col items-center gap-0.5 px-5 py-1.5 rounded-xl transition-all duration-200">
                  <div
                    className="p-1.5 rounded-lg transition-all"
                    style={isActive ? { backgroundColor: 'var(--teagreen)' } : {}}
                  >
                    <Icon
                      size={20}
                      strokeWidth={isActive ? 2.5 : 1.5}
                      style={{ color: isActive ? 'var(--text)' : 'var(--muted)' }}
                    />
                  </div>
                  <span
                    className="text-xs font-semibold"
                    style={{ color: isActive ? 'var(--text)' : 'var(--muted)' }}
                  >
                    {label}
                  </span>
                </div>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
