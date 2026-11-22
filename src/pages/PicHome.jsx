import { useState } from 'react'
import { ClipboardEdit, QrCode, Users, ArrowLeft } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import ManualAttendance from '../components/attendance/ManualAttendance'
import QrAttendance from '../components/attendance/QrAttendance'

export default function PicHome() {
  const { profile, getAllInterns } = useAuth()
  const [mode, setMode] = useState(null) // 'self' | 'manual-other' | 'qr-other'
  const [selectedIntern, setSelectedIntern] = useState(null)
  const interns = getAllInterns()

  if (mode === 'self') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-4 max-w-lg mx-auto">
        <button onClick={() => setMode(null)} className="flex items-center gap-1 text-primary-600 text-sm mb-4 hover:underline">
          <ArrowLeft size={16} /> Kembali
        </button>
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Absensi Manual</h2>
        <ManualAttendance inputBy={profile.name} />
      </div>
    )
  }

  if (mode === 'qr') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 p-4 max-w-lg mx-auto">
        <button onClick={() => setMode(null)} className="flex items-center gap-1 text-primary-600 text-sm mb-4 hover:underline">
          <ArrowLeft size={16} /> Kembali
        </button>
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Scan QR Code</h2>
        <QrAttendance />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-primary-900 to-primary-700 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center text-white mb-6">
          <p className="text-xs text-blue-200 uppercase tracking-widest">PIC Dashboard</p>
          <p className="text-2xl font-bold mt-1">{profile.name}</p>
          <p className="text-blue-200 text-sm">{profile.unit}</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button onClick={() => setMode('self')}
            className="bg-white/10 hover:bg-white/20 backdrop-blur border border-white/20 rounded-2xl p-6 text-center text-white transition-all">
            <ClipboardEdit size={28} className="mx-auto mb-2 text-blue-200" />
            <p className="font-semibold text-sm">Input Manual</p>
            <p className="text-xs text-blue-300 mt-1">Absensi diri sendiri</p>
          </button>
          <button onClick={() => setMode('qr')}
            className="bg-white/10 hover:bg-white/20 backdrop-blur border border-white/20 rounded-2xl p-6 text-center text-white transition-all">
            <QrCode size={28} className="mx-auto mb-2 text-blue-200" />
            <p className="font-semibold text-sm">Scan QR</p>
            <p className="text-xs text-blue-300 mt-1">Scan kartu pass</p>
          </button>
        </div>

        <div className="bg-white/10 backdrop-blur border border-white/20 rounded-2xl p-4">
          <p className="text-xs text-blue-200 font-semibold uppercase mb-3">Bantu Input Absensi Magang</p>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {interns.slice(0, 8).map((intern) => (
              <button key={intern.id}
                onClick={() => { setSelectedIntern(intern); setMode('self') }}
                className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/10 transition-all text-left">
                <div className="w-8 h-8 bg-white/10 rounded-full flex items-center justify-center shrink-0">
                  <Users size={14} className="text-blue-200" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">{intern.name}</p>
                  <p className="text-xs text-blue-300">{intern.unit}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
