import { useState } from 'react'
import { ShieldCheck, CheckCircle, XCircle, Clock, Search } from 'lucide-react'
import { useAttendance } from '../../context/AttendanceContext'
import { useToast } from '../../components/ui/Toast'
import Badge from '../../components/ui/Badge'
import { SHIFTS } from '../../lib/constants'

export default function AdminVerification() {
  const { attendances, updateVerification } = useAttendance()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('pending')

  const data = attendances
    .filter((a) => {
      if (filter !== 'all' && a.verification_status !== filter) return false
      if (search && !a.user_name.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

  const handleApprove = (id, name) => {
    updateVerification(id, 'approved')
    toast.success(`Absensi ${name} disetujui.`)
  }

  const handleReject = (id, name) => {
    updateVerification(id, 'rejected')
    toast.error(`Absensi ${name} ditolak.`)
  }

  const pendingCount = attendances.filter((a) => a.verification_status === 'pending').length

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Verifikasi Absensi</h1>
          <p className="text-sm text-gray-500 mt-0.5">{pendingCount} menunggu verifikasi</p>
        </div>
        {pendingCount > 0 && (
          <span className="bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">
            {pendingCount}
          </span>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1">
        {[
          { key: 'pending', label: 'Pending' },
          { key: 'approved', label: 'Disetujui' },
          { key: 'rejected', label: 'Ditolak' },
          { key: 'all', label: 'Semua' },
        ].map(({ key, label }) => (
          <button key={key} onClick={() => setFilter(key)}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
              filter === key
                ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
            }`}>
            {label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama..." className="input-field pl-9 text-sm" />
      </div>

      {/* List */}
      {data.length === 0 ? (
        <div className="text-center py-12 card p-8">
          <ShieldCheck size={48} className="mx-auto text-gray-200 dark:text-gray-600 mb-3" />
          <p className="text-gray-400 text-sm">Tidak ada data untuk diverifikasi</p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.map((record) => (
            <div key={record.id} className="card p-4">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">{record.user_name}</p>
                  <p className="text-xs text-gray-400">{record.unit} · {record.date}</p>
                </div>
                <Badge color={record.verification_status === 'approved' ? 'green' : record.verification_status === 'rejected' ? 'red' : 'gray'}>
                  {record.verification_status === 'approved' ? 'Disetujui' : record.verification_status === 'rejected' ? 'Ditolak' : 'Pending'}
                </Badge>
              </div>

              <div className="grid grid-cols-3 gap-3 text-sm mb-3">
                <div>
                  <p className="text-xs text-gray-400">Shift</p>
                  <p className="font-medium text-gray-700 dark:text-gray-300 text-xs">{SHIFTS[record.shift]?.label || record.shift}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Clock In</p>
                  <p className="font-mono text-xs text-gray-700 dark:text-gray-300">
                    {record.clock_in ? new Date(record.clock_in).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : '-'}
                  </p>
                  <Badge color={record.clock_in_status === 'late' ? 'yellow' : 'green'}>
                    {record.clock_in_status === 'late' ? 'Terlambat' : 'Tepat Waktu'}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Clock Out</p>
                  <p className="font-mono text-xs text-gray-700 dark:text-gray-300">
                    {record.clock_out ? new Date(record.clock_out).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : '-'}
                  </p>
                </div>
              </div>

              {(record.late_reason || record.early_leave_reason) && (
                <div className="p-2.5 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg mb-3">
                  {record.late_reason && (
                    <p className="text-xs text-yellow-700 dark:text-yellow-300">
                      <span className="font-semibold">Alasan Terlambat:</span> {record.late_reason}
                      {record.late_reason_detail && ` — ${record.late_reason_detail}`}
                    </p>
                  )}
                  {record.early_leave_reason && (
                    <p className="text-xs text-orange-600 dark:text-orange-400">
                      <span className="font-semibold">Alasan Pulang Cepat:</span> {record.early_leave_reason}
                      {record.early_leave_detail && ` — ${record.early_leave_detail}`}
                    </p>
                  )}
                </div>
              )}

              {record.verification_status === 'pending' && (
                <div className="flex gap-2">
                  <button onClick={() => handleApprove(record.id, record.user_name)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-green-500 hover:bg-green-600 text-white text-sm font-medium rounded-lg transition-colors">
                    <CheckCircle size={15} /> Setujui
                  </button>
                  <button onClick={() => handleReject(record.id, record.user_name)}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-colors">
                    <XCircle size={15} /> Tolak
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
