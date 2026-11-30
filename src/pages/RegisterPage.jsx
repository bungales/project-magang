import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff, UserPlus, Plane, ChevronLeft, GraduationCap, Ban } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/ui/Toast'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import bgAirport from '../assets/bg-2-bandara-malam.svg'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { register, loading, isBlacklisted } = useAuth()
  const toast = useToast()
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [institutionError, setInstitutionError] = useState('')
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm_password: '',
    institution_name: '',
  })

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const handleInstitutionBlur = () => {
    if (form.institution_name.trim() && isBlacklisted(form.institution_name)) {
      setInstitutionError(
        `Institusi "${form.institution_name.trim()}" sedang dalam masa blacklist dan tidak diizinkan mendaftarkan peserta magang baru.`
      )
    } else {
      setInstitutionError('')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirm_password) { setError('Password tidak cocok.'); return }
    if (form.password.length < 6) { setError('Password minimal 6 karakter.'); return }
    if (form.institution_name.trim() && isBlacklisted(form.institution_name)) {
      setInstitutionError(`Institusi "${form.institution_name.trim()}" sedang dalam masa blacklist.`)
      return
    }
    const result = await register({ ...form, institution: form.institution_name })
    if (result.success) {
      toast.success('Registrasi berhasil! Silakan login.')
      navigate('/login')
    } else {
      setError(result.error)
    }
  }

  const inputStyle = {
    backgroundColor: 'rgba(254,250,224,0.12)',
    borderColor: 'rgba(204,213,174,0.55)',
    color: '#FEFAE0',
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 py-8 relative overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${bgAirport})` }}
      />
      <div className="absolute inset-0" style={{ backgroundColor: 'rgba(30,24,10,0.55)' }} />

      <div className="w-full max-w-sm animate-slide-up relative z-10">

        {/* Header */}
        <div className="text-center mb-6">
          <div
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl backdrop-blur-sm mb-3"
            style={{ backgroundColor: 'rgba(204,213,174,0.25)', border: '1.5px solid rgba(204,213,174,0.5)' }}
          >
            <Plane size={26} style={{ color: '#FEFAE0' }} />
          </div>
          <h1 className="text-2xl font-bold" style={{ color: '#FEFAE0' }}>INTERN-PASS</h1>
          <p className="text-xs mt-0.5" style={{ color: '#E9EDC9' }}>
            Internship Presence &amp; Attendance Scanning System
          </p>
        </div>

        <div
          className="rounded-2xl p-8 shadow-2xl backdrop-blur-md"
          style={{
            backgroundColor: 'rgba(254,250,224,0.10)',
            border: '1.5px solid rgba(204,213,174,0.35)',
          }}
        >
          <div className="flex items-center gap-3 mb-6">
            <Link
              to="/login"
              className="p-1.5 rounded-lg transition-colors"
              style={{ color: '#E9EDC9' }}
            >
              <ChevronLeft size={20} />
            </Link>
            <h2 className="text-xl font-bold" style={{ color: '#FEFAE0' }}>Registrasi Anak Magang</h2>
          </div>

          {error && (
            <div className="rounded-xl p-3 mb-4" style={{ backgroundColor: 'rgba(220,38,38,0.25)', border: '1px solid rgba(220,38,38,0.4)' }}>
              <p className="text-sm" style={{ color: '#FCA5A5' }}>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Nama */}
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: '#E9EDC9' }}>Nama Lengkap</label>
              <input
                required value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="Nama sesuai KTP"
                className="w-full px-4 py-3 rounded-xl border focus:outline-none transition-all text-base"
                style={inputStyle}
              />
            </div>

            {/* Institusi */}
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: '#E9EDC9' }}>
                <span className="flex items-center gap-1.5">
                  <GraduationCap size={14} style={{ color: '#CCD5AE' }} />
                  Asal Sekolah / Universitas
                </span>
              </label>
              <input
                required value={form.institution_name}
                onChange={(e) => { set('institution_name', e.target.value); if (institutionError) setInstitutionError('') }}
                onBlur={handleInstitutionBlur}
                placeholder="Contoh: Universitas Riau, SMKN 1 Pekanbaru"
                className="w-full px-4 py-3 rounded-xl border focus:outline-none transition-all text-base"
                style={{
                  ...inputStyle,
                  borderColor: institutionError ? 'rgba(220,38,38,0.7)' : 'rgba(204,213,174,0.55)',
                }}
              />
              {institutionError && (
                <div className="mt-2 flex items-start gap-2 p-2.5 rounded-xl"
                  style={{ backgroundColor: 'rgba(220,38,38,0.2)', border: '1px solid rgba(220,38,38,0.4)' }}>
                  <Ban size={14} style={{ color: '#FCA5A5', marginTop: 2, flexShrink: 0 }} />
                  <p className="text-xs leading-relaxed" style={{ color: '#FCA5A5' }}>{institutionError}</p>
                </div>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: '#E9EDC9' }}>Email</label>
              <input
                type="email" required value={form.email}
                onChange={(e) => set('email', e.target.value)}
                placeholder="email@domain.com"
                className="w-full px-4 py-3 rounded-xl border focus:outline-none transition-all text-base"
                style={inputStyle}
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: '#E9EDC9' }}>Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'} required value={form.password}
                  onChange={(e) => set('password', e.target.value)}
                  placeholder="Min. 6 karakter"
                  className="w-full px-4 py-3 rounded-xl border focus:outline-none transition-all pr-10 text-base"
                  style={inputStyle}
                />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                  style={{ color: '#CCD5AE' }}>
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Konfirmasi */}
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: '#E9EDC9' }}>Konfirmasi Password</label>
              <input
                type="password" required value={form.confirm_password}
                onChange={(e) => set('confirm_password', e.target.value)}
                placeholder="Ulangi password"
                className="w-full px-4 py-3 rounded-xl border focus:outline-none transition-all text-base"
                style={inputStyle}
              />
            </div>

            <button
              type="submit" disabled={loading || !!institutionError}
              className="w-full py-3.5 font-bold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-base"
              style={{ backgroundColor: '#CCD5AE', color: '#3D2A14' }}
            >
              {loading ? <LoadingSpinner size="sm" /> : <><UserPlus size={18} /> Daftar</>}
            </button>
          </form>

          <p className="text-center text-sm mt-4" style={{ color: '#E9EDC9' }}>
            Sudah punya akun?{' '}
            <Link to="/login" className="font-bold hover:underline" style={{ color: '#CCD5AE' }}>
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
