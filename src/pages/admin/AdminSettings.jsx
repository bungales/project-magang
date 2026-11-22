import { useState } from 'react'
import { Settings, Save, Clock, Building, Bell } from 'lucide-react'
import { useToast } from '../../components/ui/Toast'
import { SHIFTS } from '../../lib/constants'

export default function AdminSettings() {
  const toast = useToast()
  const [settings, setSettings] = useState({
    company_name: 'PT Angkasa Pura Indonesia',
    system_name: 'INTERN-PASS - Internship Presence & Attendance Scanning System',
    timezone: 'Asia/Jakarta',
    late_tolerance: 15,
    auto_approve: false,
    email_notification: true,
    require_reason_late: true,
    require_reason_early: true,
  })

  const set = (k, v) => setSettings((s) => ({ ...s, [k]: v }))

  const handleSave = () => {
    localStorage.setItem('ipas-settings', JSON.stringify(settings))
    toast.success('Pengaturan berhasil disimpan.')
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Pengaturan Sistem</h1>
        <p className="text-sm text-gray-500 mt-0.5">Konfigurasi sistem absensi INTERN-PASS</p>
      </div>

      {/* General settings */}
      <div className="card p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
          <Building size={16} /> Informasi Perusahaan
        </h2>
        <div>
          <label className="label">Nama Perusahaan</label>
          <input value={settings.company_name} onChange={(e) => set('company_name', e.target.value)} className="input-field" />
        </div>
        <div>
          <label className="label">Nama Sistem</label>
          <input value={settings.system_name} onChange={(e) => set('system_name', e.target.value)} className="input-field" />
        </div>
        <div>
          <label className="label">Zona Waktu</label>
          <select value={settings.timezone} onChange={(e) => set('timezone', e.target.value)} className="input-field">
            <option value="Asia/Jakarta">Asia/Jakarta (WIB, UTC+7)</option>
            <option value="Asia/Makassar">Asia/Makassar (WITA, UTC+8)</option>
            <option value="Asia/Jayapura">Asia/Jayapura (WIT, UTC+9)</option>
          </select>
        </div>
      </div>

      {/* Attendance settings */}
      <div className="card p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
          <Clock size={16} /> Pengaturan Absensi
        </h2>

        <div>
          <label className="label">Toleransi Keterlambatan (menit)</label>
          <input type="number" min={0} max={60} value={settings.late_tolerance}
            onChange={(e) => set('late_tolerance', parseInt(e.target.value))}
            className="input-field w-32" />
          <p className="text-xs text-gray-400 mt-1">Keterlambatan di bawah toleransi tidak dihitung terlambat</p>
        </div>

        <div className="space-y-3">
          {[
            { key: 'auto_approve', label: 'Auto Approve Absensi', desc: 'Semua absensi otomatis disetujui tanpa verifikasi manual' },
            { key: 'require_reason_late', label: 'Wajib Isi Alasan Terlambat', desc: 'Pengguna wajib mengisi alasan saat terlambat clock in' },
            { key: 'require_reason_early', label: 'Wajib Isi Alasan Pulang Cepat', desc: 'Pengguna wajib mengisi alasan saat pulang lebih awal' },
            { key: 'email_notification', label: 'Notifikasi Email', desc: 'Kirim email notifikasi untuk setiap absensi' },
          ].map(({ key, label, desc }) => (
            <div key={key} className="flex items-start gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-white">{label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
              </div>
              <button onClick={() => set(key, !settings[key])}
                className={`relative w-10 h-5 rounded-full transition-colors shrink-0 ${settings[key] ? 'bg-primary-500' : 'bg-gray-200 dark:bg-gray-600'}`}>
                <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${settings[key] ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Shift info */}
      <div className="card p-5 space-y-3">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
          <Clock size={16} /> Informasi Shift (Read-only)
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(SHIFTS).map(([key, s]) => (
            <div key={key} className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
              <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">{s.label}</p>
              <p className="text-sm font-mono text-primary-600 dark:text-primary-400 mt-1">{s.clockIn} – {s.clockOut}</p>
            </div>
          ))}
        </div>
      </div>

      <button onClick={handleSave} className="btn-primary flex items-center gap-2">
        <Save size={16} /> Simpan Pengaturan
      </button>
    </div>
  )
}
