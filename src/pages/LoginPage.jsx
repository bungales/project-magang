import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff, LogIn, Plane } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/ui/Toast'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import bgPattern from '../assets/background.svg'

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

  const inputStyle = {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderColor: 'var(--teagreen)',
    color: 'var(--text)',
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{ backgroundImage: `url(${bgPattern})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
    >
      <div className="w-full max-w-md animate-slide-up">

        {/* Logo */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
            style={{ backgroundColor: 'var(--teagreen)' }}
          >
            <Plane size={30} style={{ color: 'var(--text)' }} />
          </div>
          <h1 className="text-3xl font-bold" style={{ color: 'var(--text)' }}>INTERN-PASS</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
            Internship Presence &amp; Attendance Scanning System
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>Sultan Syarif Kasim II Airport</p>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl p-8 shadow-lg"
          style={{
            backgroundColor: 'var(--white)',
            border: '1.5px solid var(--beige)',
          }}
        >
          <h2 className="text-xl font-bold mb-6" style={{ color: 'var(--text)' }}>Masuk ke Akun</h2>

          {error && (
            <div className="rounded-xl p-3 mb-4" style={{ backgroundColor: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.4)' }}>
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label">Email</label>
              <input
                type="email" required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="email@domain.com"
                className="input-field"
              />
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'} required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className="input-field pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--muted)' }}
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit" disabled={loading}
              className="btn-primary w-full py-3.5 text-base"
            >
              {loading ? <LoadingSpinner size="sm" /> : <><LogIn size={18} /> Masuk</>}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm" style={{ color: 'var(--muted)' }}>
              Belum punya akun?{' '}
              <Link to="/register" className="font-bold hover:underline" style={{ color: 'var(--text)' }}>
                Daftar di sini
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
