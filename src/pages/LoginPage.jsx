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

  // Warna input di atas background gelap foto bandara
  const inputStyle = {
    backgroundColor: 'rgba(254,250,224,0.12)',
    borderColor: 'rgba(204,213,174,0.55)',
    color: '#FEFAE0',
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${bgAirport})` }}
      />
      <div className="absolute inset-0" style={{ backgroundColor: 'rgba(30,24,10,0.55)' }} />

      <div className="w-full max-w-md animate-slide-up relative z-10">

        {/* Logo */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl backdrop-blur-sm mb-4"
            style={{ backgroundColor: 'rgba(204,213,174,0.25)', border: '1.5px solid rgba(204,213,174,0.5)' }}
          >
            <Plane size={30} style={{ color: '#FEFAE0' }} />
          </div>
          <h1 className="text-3xl font-bold" style={{ color: '#FEFAE0' }}>INTERN-PASS</h1>
          <p className="text-sm mt-1" style={{ color: '#E9EDC9' }}>
            Internship Presence &amp; Attendance Scanning System
          </p>
          <p className="text-xs mt-1" style={{ color: '#CCD5AE' }}>Sultan Syarif Kasim II Airport</p>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl p-8 shadow-2xl backdrop-blur-md"
          style={{
            backgroundColor: 'rgba(254,250,224,0.10)',
            border: '1.5px solid rgba(204,213,174,0.35)',
          }}
        >
          <h2 className="text-xl font-bold mb-6" style={{ color: '#FEFAE0' }}>Masuk ke Akun</h2>

          {error && (
            <div className="rounded-xl p-3 mb-4" style={{ backgroundColor: 'rgba(220,38,38,0.25)', border: '1px solid rgba(220,38,38,0.4)' }}>
              <p className="text-sm" style={{ color: '#FCA5A5' }}>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: '#E9EDC9' }}>Email</label>
              <input
                type="email" required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="email@domain.com"
                className="w-full px-4 py-3 rounded-xl border focus:outline-none transition-all text-base"
                style={inputStyle}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: '#E9EDC9' }}>Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'} required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 rounded-xl border focus:outline-none transition-all pr-12 text-base"
                  style={inputStyle}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                  style={{ color: '#CCD5AE' }}
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit" disabled={loading}
              className="w-full py-3.5 font-bold rounded-xl transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-60 text-base"
              style={{ backgroundColor: '#CCD5AE', color: '#3D2A14' }}
            >
              {loading ? <LoadingSpinner size="sm" /> : <><LogIn size={18} /> Masuk</>}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm" style={{ color: '#E9EDC9' }}>
              Belum punya akun?{' '}
              <Link to="/register" className="font-bold hover:underline" style={{ color: '#CCD5AE' }}>
                Daftar di sini
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
