import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff, UserPlus, Plane, ChevronLeft } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/ui/Toast'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import { UNITS, AREAS } from '../lib/constants'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { register, loading } = useAuth()
  const toast = useToast()
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm_password: '',
    unit: '',
    area: '',
    period_start: '',
    period_end: '',
    pic: '',
    institution: 'PT Angkasa Pura Indonesia',
  })

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirm_password) {
      setError('Password tidak cocok.')
      return
    }
    if (form.password.length < 6) {
      setError('Password minimal 6 karakter.')
      return
    }
    const result = await register(form)
    if (result.success) {
      toast.success('Registrasi berhasil! Silakan login.')
      navigate('/login')
    } else {
      setError(result.error)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-primary-900 to-primary-800 flex items-center justify-center p-4 py-8">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-white/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-lg animate-slide-up">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-primary-500/20 rounded-2xl backdrop-blur-sm mb-3 border border-primary-400/30">
            <Plane size={26} className="text-primary-400" />
          </div>
          <h1 className="text-2xl font-bold text-white">IPAS</h1>
          <p className="text-primary-300 text-xs mt-0.5">Intern Presence & Activity System</p>
        </div>

        <div className="bg-white/5 backdrop-blur-md border border-primary-500/30 rounded-2xl p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <Link to="/login" className="p-1.5 rounded-lg hover:bg-primary-500/20 transition-colors text-primary-300 hover:text-white">
              <ChevronLeft size={20} />
            </Link>
            <h2 className="text-xl font-semibold text-white">Registrasi Anak Magang</h2>
          </div>

          {error && (
            <div className="bg-red-500/20 border border-red-400/30 rounded-lg p-3 mb-4">
              <p className="text-red-200 text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-primary-200 mb-1.5">Nama Lengkap</label>
                <input
                  required value={form.name} onChange={(e) => set('name', e.target.value)}
                  placeholder="Nama sesuai KTP"
                  className="w-full px-4 py-2.5 bg-white/5 border border-primary-500/30 rounded-xl text-white placeholder-primary-400/60 focus:outline-none focus:ring-2 focus:ring-primary-400/50 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-primary-200 mb-1.5">Email</label>
                <input
                  type="email" required value={form.email} onChange={(e) => set('email', e.target.value)}
                  placeholder="email@domain.com"
                  className="w-full px-4 py-2.5 bg-white/5 border border-primary-500/30 rounded-xl text-white placeholder-primary-400/60 focus:outline-none focus:ring-2 focus:ring-primary-400/50 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-primary-200 mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'} required value={form.password}
                    onChange={(e) => set('password', e.target.value)}
                    placeholder="Min. 6 karakter"
                    className="w-full px-4 py-2.5 bg-white/5 border border-primary-500/30 rounded-xl text-white placeholder-primary-400/60 focus:outline-none focus:ring-2 focus:ring-primary-400/50 text-sm pr-10"
                  />
                  <button type="button" onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-primary-400">
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-primary-200 mb-1.5">Konfirmasi Password</label>
                <input
                  type="password" required value={form.confirm_password}
                  onChange={(e) => set('confirm_password', e.target.value)}
                  placeholder="Ulangi password"
                  className="w-full px-4 py-2.5 bg-white/5 border border-primary-500/30 rounded-xl text-white placeholder-primary-400/60 focus:outline-none focus:ring-2 focus:ring-primary-400/50 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-primary-200 mb-1.5">Unit Kerja</label>
                <select required value={form.unit} onChange={(e) => set('unit', e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/5 border border-primary-500/30 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary-400/50 text-sm">
                  <option value="" className="text-gray-900">Pilih Unit</option>
                  {UNITS.map((u) => <option key={u} value={u} className="text-gray-900">{u}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-primary-200 mb-1.5">Area Kerja</label>
                <select required value={form.area} onChange={(e) => set('area', e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/5 border border-primary-500/30 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary-400/50 text-sm">
                  <option value="" className="text-gray-900">Pilih Area</option>
                  {AREAS.map((a) => <option key={a} value={a} className="text-gray-900">{a}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-primary-200 mb-1.5">Mulai Magang</label>
                <input
                  type="date" required value={form.period_start} onChange={(e) => set('period_start', e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/5 border border-primary-500/30 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary-400/50 text-sm [color-scheme:dark]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-primary-200 mb-1.5">Selesai Magang</label>
                <input
                  type="date" required value={form.period_end} onChange={(e) => set('period_end', e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/5 border border-primary-500/30 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-primary-400/50 text-sm [color-scheme:dark]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-primary-200 mb-1.5">PIC / Pembimbing</label>
                <input
                  value={form.pic} onChange={(e) => set('pic', e.target.value)}
                  placeholder="Nama pembimbing lapangan"
                  className="w-full px-4 py-2.5 bg-white/5 border border-primary-500/30 rounded-xl text-white placeholder-primary-400/60 focus:outline-none focus:ring-2 focus:ring-primary-400/50 text-sm"
                />
              </div>
            </div>

            <button type="submit" disabled={loading}
              className="w-full py-3 bg-primary-400 hover:bg-primary-300 text-gray-900 font-semibold rounded-xl transition-all flex items-center justify-center gap-2 mt-2 disabled:opacity-60">
              {loading ? <LoadingSpinner size="sm" /> : <><UserPlus size={18} /> Daftar</>}
            </button>
          </form>

          <p className="text-center text-primary-300 text-sm mt-4">
            Sudah punya akun?{' '}
            <Link to="/login" className="text-primary-400 font-semibold hover:text-white hover:underline">Login</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
