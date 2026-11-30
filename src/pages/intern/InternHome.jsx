import { useState } from 'react'
import { ClipboardEdit, QrCode, Info } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { formatDate, getJakartaTime } from '../../lib/utils'
import ManualAttendance from '../../components/attendance/ManualAttendance'
import QrAttendance from '../../components/attendance/QrAttendance'

export default function InternHome() {
  const { profile } = useAuth()
  const [method, setMethod] = useState(null)
  const now = getJakartaTime()

  if (method === 'manual') {
    return (
      <div className="py-5 space-y-4">
        <button
          onClick={() => setMethod(null)}
          className="text-sm font-semibold hover:underline flex items-center gap-1"
          style={{ color: 'var(--muted)' }}
        >
          ← Kembali
        </button>
        <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>Input Manual</h2>
        <ManualAttendance inputBy={profile.name} />
      </div>
    )
  }

  if (method === 'qr') {
    return (
      <div className="py-5 space-y-4">
        <button
          onClick={() => setMethod(null)}
          className="text-sm font-semibold hover:underline flex items-center gap-1"
          style={{ color: 'var(--muted)' }}
        >
          ← Kembali
        </button>
        <h2 className="text-lg font-bold" style={{ color: 'var(--text)' }}>Scan QR Code</h2>
        <QrAttendance />
      </div>
    )
  }

  return (
    <div className="py-5 space-y-5 animate-fade-in">

      {/* ── Banner selamat datang ─────────────────────────── */}
      <div
        className="rounded-2xl p-5"
        style={{
          background: 'linear-gradient(135deg, #CCD5AE 0%, #E9EDC9 100%)',
          border: '1.5px solid #CCD5AE',
        }}
      >
        <p className="text-sm" style={{ color: 'var(--muted)' }}>Selamat datang,</p>
        <p className="text-2xl font-bold mt-0.5" style={{ color: 'var(--text)' }}>{profile.name}</p>
        <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{formatDate(now)}</p>
        <div className="mt-3 flex items-center gap-2 flex-wrap">
          {profile.unit && (
            <span
              className="px-3 py-1 rounded-full text-xs font-semibold"
              style={{ backgroundColor: 'rgba(61,42,20,0.12)', color: 'var(--text)' }}
            >
              {profile.unit}
            </span>
          )}
          {profile.area && (
            <span
              className="px-3 py-1 rounded-full text-xs font-semibold"
              style={{ backgroundColor: 'rgba(61,42,20,0.12)', color: 'var(--text)' }}
            >
              {profile.area}
            </span>
          )}
        </div>
      </div>

      {/* ── Info card ─────────────────────────────────────── */}
      <div
        className="rounded-2xl p-4"
        style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)' }}
      >
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--muted)' }}>ID Magang</p>
            <p className="font-bold font-mono text-xs mt-0.5" style={{ color: 'var(--text)' }}>{profile.intern_id}</p>
          </div>
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--muted)' }}>Instansi</p>
            <p className="font-bold text-xs mt-0.5" style={{ color: 'var(--text)' }}>
              {profile.institution_name || profile.institution || '-'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--muted)' }}>Periode</p>
            <p className="font-bold text-xs mt-0.5" style={{ color: 'var(--text)' }}>
              {profile.period_start && profile.period_end
                ? `${profile.period_start} s/d ${profile.period_end}`
                : '-'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--muted)' }}>PIC</p>
            <p className="font-bold text-xs mt-0.5" style={{ color: 'var(--text)' }}>{profile.pic || '-'}</p>
          </div>
        </div>
      </div>

      {/* ── Pilih metode absensi ──────────────────────────── */}
      <div>
        <p className="text-sm font-bold mb-3" style={{ color: 'var(--text)' }}>Pilih Metode Absensi</p>
        <div className="grid grid-cols-2 gap-3">

          <button
            onClick={() => setMethod('manual')}
            className="rounded-2xl p-5 text-center transition-all duration-200 hover:shadow-md active:scale-95"
            style={{
              backgroundColor: 'var(--white)',
              border: '1.5px solid var(--beige)',
            }}
            onMouseEnter={e => e.currentTarget.style.borderColor = '#CCD5AE'}
            onMouseLeave={e => e.currentTarget.style.borderColor = '#E9EDC9'}
          >
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3"
              style={{ backgroundColor: 'var(--beige)' }}
            >
              <ClipboardEdit size={24} style={{ color: 'var(--text)' }} />
            </div>
            <p className="font-bold text-sm" style={{ color: 'var(--text)' }}>Input Manual</p>
            <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>Isi data absensi secara manual</p>
          </button>

          <button
            onClick={() => setMethod('qr')}
            className="rounded-2xl p-5 text-center transition-all duration-200 hover:shadow-md active:scale-95"
            style={{
              backgroundColor: 'var(--white)',
              border: '1.5px solid var(--beige)',
            }}
            onMouseEnter={e => e.currentTarget.style.borderColor = '#CCD5AE'}
            onMouseLeave={e => e.currentTarget.style.borderColor = '#E9EDC9'}
          >
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3"
              style={{ backgroundColor: 'var(--teagreen)' }}
            >
              <QrCode size={24} style={{ color: 'var(--text)' }} />
            </div>
            <p className="font-bold text-sm" style={{ color: 'var(--text)' }}>Scan QR Code</p>
            <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>Scan kartu pass bandara</p>
          </button>

        </div>
      </div>

      {/* ── Info shift ────────────────────────────────────── */}
      <div
        className="rounded-2xl p-4"
        style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)' }}
      >
        <p className="text-xs font-bold uppercase tracking-wide mb-3 flex items-center gap-1.5"
          style={{ color: 'var(--muted)' }}>
          <Info size={13} /> Informasi Shift
        </p>
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: 'Kantor',         time: '08:00 – 17:00' },
            { label: 'Pagi',           time: '07:00 – 14:00' },
            { label: 'Siang',          time: '12:00 – 19:00' },
            { label: 'Pagi Siang (PS)',time: '07:00 – 19:00' },
          ].map((s) => (
            <div
              key={s.label}
              className="p-2.5 rounded-xl"
              style={{ backgroundColor: 'var(--cornsilk)' }}
            >
              <p className="text-xs font-bold" style={{ color: 'var(--text)' }}>{s.label}</p>
              <p className="text-xs font-mono mt-0.5" style={{ color: 'var(--muted)' }}>{s.time}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  )
}
