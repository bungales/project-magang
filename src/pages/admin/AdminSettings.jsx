import { useState } from 'react'
import { Save, Clock, Bell, FileText, AlertTriangle } from 'lucide-react'
import { useToast } from '../../components/ui/Toast'
import { SHIFTS } from '../../lib/constants'

const DEFAULT_SETTINGS = {
  late_tolerance: 15,
  notification_enabled: true,
  require_reason_late: true,
  require_reason_early: true,
  auto_approve: false,
}

function ToggleRow({ label, desc, value, onChange }) {
  return (
    <div
      style={{
        display: 'flex', alignItems: 'flex-start', gap: '0.75rem',
        padding: '0.75rem', borderRadius: '0.75rem',
        border: '1px solid transparent',
        transition: 'background 0.15s',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--cornsilk)')}
      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
    >
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text)' }}>{label}</p>
        {desc && <p style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: 2 }}>{desc}</p>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!value)}
        style={{
          position: 'relative', width: 40, height: 22, borderRadius: 999,
          backgroundColor: value ? 'var(--teagreen)' : 'var(--beige)',
          border: '1.5px solid ' + (value ? 'var(--teahover)' : 'var(--teagreen)'),
          cursor: 'pointer', flexShrink: 0, transition: 'background 0.2s',
          outline: 'none',
        }}
        aria-pressed={value}
      >
        <span
          style={{
            position: 'absolute', top: 2,
            left: value ? 18 : 2,
            width: 14, height: 14,
            backgroundColor: 'var(--white)',
            borderRadius: '50%',
            boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
            transition: 'left 0.2s',
          }}
        />
      </button>
    </div>
  )
}

function Section({ title, icon: Icon, children }) {
  return (
    <div
      style={{
        backgroundColor: 'var(--white)',
        border: '1.5px solid var(--beige)',
        borderRadius: '1rem',
        padding: '1.25rem',
        display: 'flex', flexDirection: 'column', gap: '0.75rem',
      }}
    >
      <h2
        style={{
          fontSize: '0.875rem', fontWeight: 600, color: 'var(--text)',
          display: 'flex', alignItems: 'center', gap: '0.5rem',
          paddingBottom: '0.75rem',
          borderBottom: '1.5px solid var(--beige)',
        }}
      >
        {Icon && <Icon size={16} style={{ color: 'var(--muted)' }} />}
        {title}
      </h2>
      {children}
    </div>
  )
}

// Build default shift times from SHIFTS constant
const DEFAULT_SHIFT_TIMES = Object.fromEntries(
  Object.entries(SHIFTS).map(([key, s]) => [
    key,
    { clockIn: s.clockIn, clockOut: s.clockOut },
  ])
)

function parseTime(str) {
  const [h, m] = str.split(':').map(Number)
  return { hour: isNaN(h) ? 0 : h, minute: isNaN(m) ? 0 : m }
}

export default function AdminSettings() {
  const toast = useToast()

  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('ipas-settings')
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : { ...DEFAULT_SETTINGS }
    } catch {
      return { ...DEFAULT_SETTINGS }
    }
  })

  const [shiftTimes, setShiftTimes] = useState(() => {
    try {
      const saved = localStorage.getItem('ipas-shift-times')
      return saved ? { ...DEFAULT_SHIFT_TIMES, ...JSON.parse(saved) } : { ...DEFAULT_SHIFT_TIMES }
    } catch {
      return { ...DEFAULT_SHIFT_TIMES }
    }
  })

  const set = (k, v) => setSettings((s) => ({ ...s, [k]: v }))

  const setShift = (shiftKey, field, value) => {
    setShiftTimes((prev) => ({
      ...prev,
      [shiftKey]: { ...prev[shiftKey], [field]: value },
    }))
  }

  const handleSave = () => {
    // Validate shift times format
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/
    for (const [key, times] of Object.entries(shiftTimes)) {
      if (!timeRegex.test(times.clockIn) || !timeRegex.test(times.clockOut)) {
        toast.error(`Format waktu shift ${SHIFTS[key]?.label} tidak valid. Gunakan format HH:MM.`)
        return
      }
      const inT = parseTime(times.clockIn)
      const outT = parseTime(times.clockOut)
      const inMin = inT.hour * 60 + inT.minute
      const outMin = outT.hour * 60 + outT.minute
      if (outMin <= inMin) {
        toast.error(`Jam keluar shift ${SHIFTS[key]?.label} harus lebih besar dari jam masuk.`)
        return
      }
    }
    localStorage.setItem('ipas-settings', JSON.stringify(settings))
    localStorage.setItem('ipas-shift-times', JSON.stringify(shiftTimes))
    toast.success('Pengaturan berhasil disimpan.')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text)' }}>Pengaturan Sistem</h1>
        <p style={{ fontSize: '0.875rem', color: 'var(--muted)', marginTop: 2 }}>Konfigurasi sistem absensi INTERN-PASS</p>
      </div>

      {/* Toleransi Keterlambatan */}
      <Section title="Toleransi Keterlambatan" icon={Clock}>
        <div>
          <label className="label">Toleransi (menit)</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <input
              type="number"
              min={0}
              max={60}
              value={settings.late_tolerance}
              onChange={(e) => set('late_tolerance', parseInt(e.target.value, 10) || 0)}
              className="input-field"
              style={{ width: 100, fontSize: '1rem', fontWeight: 600 }}
            />
            <span style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>menit</span>
          </div>
          <p style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: '0.4rem' }}>
            Keterlambatan di bawah nilai ini tidak dihitung terlambat.
          </p>
        </div>
      </Section>

      {/* Notifikasi */}
      <Section title="Notifikasi" icon={Bell}>
        <ToggleRow
          label="Aktifkan Notifikasi"
          desc="Tampilkan notifikasi untuk setiap aktivitas absensi"
          value={settings.notification_enabled}
          onChange={(v) => set('notification_enabled', v)}
        />
      </Section>

      {/* Kewajiban Isi Alasan */}
      <Section title="Kewajiban Mengisi Alasan" icon={FileText}>
        <ToggleRow
          label="Alasan Wajib Saat Terlambat"
          desc="Peserta magang wajib mengisi alasan ketika clock-in terlambat"
          value={settings.require_reason_late}
          onChange={(v) => set('require_reason_late', v)}
        />
        <ToggleRow
          label="Alasan Wajib Saat Pulang Awal"
          desc="Peserta magang wajib mengisi alasan ketika clock-out lebih awal dari jadwal"
          value={settings.require_reason_early}
          onChange={(v) => set('require_reason_early', v)}
        />
      </Section>

      {/* Verifikasi */}
      <Section title="Verifikasi Absensi" icon={AlertTriangle}>
        <ToggleRow
          label="Auto Approve Absensi"
          desc="Semua record absensi otomatis disetujui tanpa perlu verifikasi manual oleh admin"
          value={settings.auto_approve}
          onChange={(v) => set('auto_approve', v)}
        />
        {settings.auto_approve && (
          <div
            style={{
              padding: '0.75rem', borderRadius: '0.75rem',
              backgroundColor: '#fef9c3', border: '1px solid #fde047',
              fontSize: '0.8rem', color: '#854d0e',
            }}
          >
            ⚠ Auto approve aktif — semua absensi langsung disetujui tanpa review admin.
          </div>
        )}
      </Section>

      {/* Info Shift (editable) */}
      <div
        style={{
          backgroundColor: 'var(--white)',
          border: '1.5px solid var(--beige)',
          borderRadius: '1rem',
          padding: '1.25rem',
        }}
      >
        <h2
          style={{
            fontSize: '0.875rem', fontWeight: 600, color: 'var(--text)',
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            paddingBottom: '0.75rem',
            borderBottom: '1.5px solid var(--beige)',
            marginBottom: '0.75rem',
          }}
        >
          <Clock size={16} style={{ color: 'var(--muted)' }} />
          Pengaturan Jam Shift
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
          {Object.entries(SHIFTS).map(([key, s]) => (
            <div
              key={key}
              style={{
                padding: '0.75rem 1rem',
                backgroundColor: 'var(--cornsilk)',
                border: '1.5px solid var(--beige)',
                borderRadius: '0.75rem',
              }}
            >
              <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text)', marginBottom: '0.5rem' }}>
                {s.label}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.7rem', color: 'var(--muted)', display: 'block', marginBottom: 2 }}>
                    Masuk
                  </label>
                  <input
                    type="time"
                    value={shiftTimes[key]?.clockIn ?? s.clockIn}
                    onChange={(e) => setShift(key, 'clockIn', e.target.value)}
                    className="input-field"
                    style={{ width: '100%', fontSize: '0.9rem', fontFamily: 'monospace', padding: '0.3rem 0.5rem' }}
                  />
                </div>
                <span style={{ color: 'var(--muted)', paddingTop: '1.2rem', fontSize: '0.9rem' }}>–</span>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.7rem', color: 'var(--muted)', display: 'block', marginBottom: 2 }}>
                    Keluar
                  </label>
                  <input
                    type="time"
                    value={shiftTimes[key]?.clockOut ?? s.clockOut}
                    onChange={(e) => setShift(key, 'clockOut', e.target.value)}
                    className="input-field"
                    style={{ width: '100%', fontSize: '0.9rem', fontFamily: 'monospace', padding: '0.3rem 0.5rem' }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
        <p style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: '0.6rem' }}>
          Perubahan jam shift berlaku setelah disimpan dan akan digunakan untuk perhitungan keterlambatan &amp; pulang awal.
        </p>
      </div>

      {/* Save button */}
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          onClick={handleSave}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.65rem 1.25rem',
            backgroundColor: 'var(--teagreen)',
            border: '1.5px solid var(--teahover)',
            borderRadius: '0.75rem', cursor: 'pointer',
            color: 'var(--text)', fontWeight: 700, fontSize: '0.875rem',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--teahover)')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--teagreen)')}
        >
          <Save size={16} /> Simpan Pengaturan
        </button>
      </div>
    </div>
  )
}