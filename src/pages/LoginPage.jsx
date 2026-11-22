import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff, LogIn, Plane } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/ui/Toast'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import bgAirport from '../assets/bg-2-bandara-malam.svg'

export default function LoginPage() {
  const navigate = useNavigate()
  const { login, loading } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const result = await login(form.email, form.password)
    if (result.success) {
      toast.success('Login berhasil! Selamat datang di INTERN-PASS.')
      if (result.profile.role === 'admin') navigate('/admin')
      else navigate('/intern')
    } else {
      setError(result.error)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background image */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${bgAirport})` }}
      />
      {/* Overlay gelap agar form tetap terbaca */}
      <div className="absolute inset-0 bg-black/40" />

      <div className="w-full max-w-md animate-slide-up relative z-10">
        {/* Logo & Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-500/20 rounded-2xl backdrop-blur-sm mb-4 border border-primary-400/30">
            <Plane size={30} className="text-primary-400" />
          </div>
          <h1 className="text-3xl font-bold text-white">INTERN-PASS</h1>
          <p className="text-primary-300 text-sm mt-1">Internship Presence & Attendance Scanning System</p>
          <p className="text-primary-400 text-xs mt-1">Sultan Syarif Kasim II Airport</p>
        </div>

        {/* Card */}
        <div className="bg-white/5 backdrop-blur-md border border-primary-500/30 rounded-2xl p-8 shadow-2xl">
          <h2 className="text-xl font-semibold text-white mb-6">Masuk ke Akun</h2>

          {error && (
            <div className="bg-red-500/20 border border-red-400/30 rounded-lg p-3 mb-4">
              <p className="text-red-300 text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-primary-200 mb-1.5">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="email@domain.com"
                className="w-full px-4 py-3 bg-white/5 border border-primary-500/30 rounded-xl text-white placeholder-primary-400/60 focus:outline-none focus:ring-2 focus:ring-primary-400/50 transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-primary-200 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 bg-white/5 border border-primary-500/30 rounded-xl text-white placeholder-primary-400/60 focus:outline-none focus:ring-2 focus:ring-primary-400/50 transition-all pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-primary-400 hover:text-white transition-colors"
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-primary-400 hover:bg-primary-300 text-gray-900 font-semibold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? <LoadingSpinner size="sm" /> : <><LogIn size={18} /> Masuk</>}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-primary-300 text-sm">
              Belum punya akun?{' '}
              <Link to="/register" className="text-primary-400 font-semibold hover:text-white hover:underline">
                Daftar di sini
              </Link>
            </p>
          </div>
        </div>

        {/* Demo credentials */}
        <div className="mt-4 bg-white/5 border border-primary-500/20 rounded-xl p-4">
          <p className="text-primary-300 text-xs font-medium mb-2">Demo Akun:</p>
          <div className="grid grid-cols-3 gap-2 text-xs text-primary-400">
            <div>
              <p className="font-medium text-primary-200">Admin</p>
              <p>admin@internpass.id</p>
              <p>admin123</p>
            </div>
            <div>
              <p className="font-medium text-primary-200">Intern</p>
              <p>budi@intern.id</p>
              <p>intern123</p>
            </div>
            <div>
              <p className="font-medium text-primary-200">PIC</p>
              <p>pic@internpass.id</p>
              <p>pic123</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
