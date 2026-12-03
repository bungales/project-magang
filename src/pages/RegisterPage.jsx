import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Eye, EyeOff, UserPlus, Plane, ChevronLeft, GraduationCap, Ban } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/ui/Toast'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import bgPattern from '../assets/background.svg'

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

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 py-8 relative overflow-hidden"
      style={{ backgroundImage: `url(${bgPattern})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
    >
      <div className="w-full max-w-sm animate-slide-up">

        {/* Header */}
        <div className="text-center mb-6">
          <div
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-3"
            style={{ backgroundColor: 'var(--teagreen)' }}
          >
            <Plane size={26} style={{ color: 'var(--text)' }} />
          </div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text)' }}>INTERN-PASS</h1>
          <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
            Internship Presence &amp; Attendance Scanning System
          </p>
        </div>

        <div
          className="rounded-2xl p-8 shadow-lg"
          style={{
            backgroundColor: 'var(--white)',
            border: '1.5px solid var(--beige)',
          }}
        >
          <div className="flex items-center gap-3 mb-6">
            <Link to="/login" className="p-1.5 rounded-lg" style={{ color: 'var(--muted)' }}>
              <ChevronLeft size={20} />
            </Link>
            <h2 className="text-xl font-bold" style={{ color: 'var(--text)' }}>Registrasi Anak Magang</h2>
          </div>

          {error && (
            <div className="rounded-xl p-3 mb-4" style={{ backgroundColor: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.4)' }}>
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">

            <div>
              <label className="label">Nama Lengkap</label>
              <input required value={form.name} onChange={(e) => set('name', e.target.value)}
                placeholder="Nama sesuai KTP" className="input-field" />
            </div>

            <div>
              <label className="label flex items-center gap-1.5">
                <GraduationCap size={14} style={{ color: 'var(--muted)' }} />
                Asal Sekolah / Universitas
              </label>
              <input
                required value={form.institution_name}
                onChange={(e) => { set('institution_name', e.target.value); if (institutionError) setInstitutionError('') }}
                onBlur={handleInstitutionBlur}
                placeholder="Contoh: Universitas Riau, SMKN 1 Pekanbaru"
                className="input-field"
                style={{
                  borderColor: institutionError ? 'rgba(220,38,38,0.7)' : 'var(--teagreen)',
                }}
              />
              {institutionError && (
                <div className="mt-2 flex items-start gap-2 p-2.5 rounded-xl"
                  style={{ backgroundColor: 'rgba(220,38,38,0.15)', border: '1px solid rgba(220,38,38,0.4)' }}>
                  <Ban size={14} style={{ color: '#dc2626', marginTop: 2, flexShrink: 0 }} />
                  <p className="text-xs leading-relaxed text-red-700">{institutionError}</p>
                </div>
              )}
            </div>

            <div>
              <label className="label">Email</label>
              <input type="email" required value={form.email}
                onChange={(e) => set('email', e.target.value)}
                placeholder="email@domain.com" className="input-field" />
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'} required value={form.password}
                  onChange={(e) => set('password', e.target.value)}
                  placeholder="Min. 6 karakter" className="input-field pr-10" />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--muted)' }}>
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="label">Konfirmasi Password</label>
              <input type="password" required value={form.confirm_password}
                onChange={(e) => set('confirm_password', e.target.value)}
                placeholder="Ulangi password" className="input-field" />
            </div>

            <button type="submit" disabled={loading || !!institutionError}
              className="btn-primary w-full py-3.5 text-base">
              {loading ? <LoadingSpinner size="sm" /> : <><UserPlus size={18} /> Daftar</>}
            </button>
          </form>

          <p className="text-center text-sm mt-4" style={{ color: 'var(--muted)' }}>
            Sudah punya akun?{' '}
            <Link to="/login" className="font-bold hover:underline" style={{ color: 'var(--text)' }}>
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
