import { useState } from 'react'
import { ClipboardEdit, QrCode, Clock, Info } from 'lucide-react'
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
        <button onClick={() => setMethod(null)}
          className="text-sm text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1">
          ← Kembali
        </button>
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Input Manual</h2>
        <ManualAttendance inputBy={profile.name} />
      </div>
    )
  }

  if (method === 'qr') {
    return (
      <div className="py-5 space-y-4">
        <button onClick={() => setMethod(null)}
          className="text-sm text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1">
          ← Kembali
        </button>
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Scan QR Code</h2>
        <QrAttendance />
      </div>
    )
  }

  return (
    <div className="py-5 space-y-5 animate-fade-in">
      {/* Greeting */}
      <div className="card p-5 bg-gradient-to-br from-primary-500 to-primary-700 text-gray-900 border-0">
        <p className="text-gray-700 text-sm">Selamat datang,</p>
        <p className="text-xl font-bold mt-0.5 text-gray-900">{profile.name}</p>
        <p className="text-gray-700 text-sm mt-1">{formatDate(now)}</p>
        <div className="mt-3 flex items-center gap-3 text-sm">
          <span className="bg-black/10 px-3 py-1 rounded-full text-xs font-medium">{profile.unit}</span>
          <span className="bg-black/10 px-3 py-1 rounded-full text-xs font-medium">{profile.area}</span>
        </div>
      </div>

      {/* Info card */}
      <div className="card p-4">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs text-gray-400">ID Magang</p>
            <p className="font-semibold text-gray-900 dark:text-white font-mono text-xs">{profile.intern_id}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Instansi</p>
            <p className="font-semibold text-gray-900 dark:text-white text-xs">{profile.institution}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Periode</p>
            <p className="font-semibold text-gray-900 dark:text-white text-xs">
              {profile.period_start} s/d {profile.period_end}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400">PIC</p>
            <p className="font-semibold text-gray-900 dark:text-white text-xs">{profile.pic || '-'}</p>
          </div>
        </div>
      </div>

      {/* Method selection */}
      <div>
        <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Pilih Metode Absensi</p>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setMethod('manual')}
            className="card p-5 text-center hover:border-primary-300 dark:hover:border-primary-700 hover:shadow-md transition-all duration-200 group"
          >
            <div className="w-12 h-12 bg-primary-50 dark:bg-primary-900/20 rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:bg-primary-100 dark:group-hover:bg-primary-900/40 transition-colors">
              <ClipboardEdit size={24} className="text-primary-600 dark:text-primary-400" />
            </div>
            <p className="font-semibold text-gray-900 dark:text-white text-sm">Input Manual</p>
            <p className="text-xs text-gray-400 mt-1">Isi data absensi secara manual</p>
          </button>

          <button
            onClick={() => setMethod('qr')}
            className="card p-5 text-center hover:border-primary-300 dark:hover:border-primary-700 hover:shadow-md transition-all duration-200 group"
          >
            <div className="w-12 h-12 bg-green-50 dark:bg-green-900/20 rounded-2xl flex items-center justify-center mx-auto mb-3 group-hover:bg-green-100 dark:group-hover:bg-green-900/40 transition-colors">
              <QrCode size={24} className="text-green-600 dark:text-green-400" />
            </div>
            <p className="font-semibold text-gray-900 dark:text-white text-sm">Scan QR Code</p>
            <p className="text-xs text-gray-400 mt-1">Scan kartu pass bandara</p>
          </button>
        </div>
      </div>

      {/* Shift info */}
      <div className="card p-4">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
          <Info size={13} /> Informasi Shift
        </p>
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: 'Kantor', time: '08:00 – 17:00' },
            { label: 'Pagi', time: '07:00 – 14:00' },
            { label: 'Siang', time: '12:00 – 19:00' },
            { label: 'Pagi Siang (PS)', time: '07:00 – 19:00' },
          ].map((s) => (
            <div key={s.label} className="p-2.5 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">{s.label}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">{s.time}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
