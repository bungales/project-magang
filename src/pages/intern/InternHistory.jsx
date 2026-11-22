import { useState } from 'react'
import { Calendar, Search } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useAttendance } from '../../context/AttendanceContext'
import Badge from '../../components/ui/Badge'
import { SHIFTS } from '../../lib/constants'

const statusColor = {
  ontime: 'green', late: 'yellow', early_leave: 'yellow',
  overtime: 'blue', pending: 'gray', approved: 'green', rejected: 'red',
}
const statusLabel = {
  ontime: 'Tepat Waktu', late: 'Terlambat', early_leave: 'Pulang Cepat',
  overtime: 'Lembur', pending: 'Pending', approved: 'Disetujui', rejected: 'Ditolak',
}

export default function InternHistory() {
  const { profile } = useAuth()
  const { attendances } = useAttendance()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const PER_PAGE = 10

  const myRecords = attendances
    .filter((a) => a.user_id === profile.id)
    .filter((a) => !search || a.date.includes(search))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

  const totalPages = Math.ceil(myRecords.length / PER_PAGE)
  const paged = myRecords.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  return (
    <div className="py-5 space-y-5 animate-fade-in">
      <div>
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Riwayat Absensi</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">Total {myRecords.length} record</p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          placeholder="Cari tanggal (YYYY-MM-DD)..."
          className="input-field pl-9 text-sm"
        />
      </div>

      {/* List */}
      {paged.length === 0 ? (
        <div className="text-center py-16 card p-8">
          <Calendar size={48} className="mx-auto text-gray-200 dark:text-gray-600 mb-3" />
          <p className="text-gray-400 text-sm font-medium">Belum ada data absensi</p>
          <p className="text-gray-300 dark:text-gray-600 text-xs mt-1">
            Lakukan absensi terlebih dahulu
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {paged.map((record) => (
            <div key={record.id} className="card p-4 hover:shadow-md transition-shadow border-l-4 border-l-primary-400">
              {/* Header */}
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <p className="text-sm font-bold text-gray-900 dark:text-white">{record.date}</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    Shift {SHIFTS[record.shift]?.label || record.shift}
                    {' · '}
                    {record.method === 'qr' ? 'QR Code' : 'Manual'}
                  </p>
                </div>
                <Badge color={statusColor[record.verification_status] || 'gray'}>
                  {statusLabel[record.verification_status] || record.verification_status}
                </Badge>
              </div>

              {/* Clock times */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-2.5">
                  <p className="text-xs text-gray-400 mb-1">Clock In</p>
                  <p className="font-mono text-sm font-bold text-gray-900 dark:text-white">
                    {record.clock_in
                      ? new Date(record.clock_in).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
                      : '--:--'}
                  </p>
                  <Badge color={statusColor[record.clock_in_status] || 'gray'}>
                    {record.clock_in_status === 'late' ? 'Terlambat' : 'Tepat Waktu'}
                  </Badge>
                </div>

                <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-2.5">
                  <p className="text-xs text-gray-400 mb-1">Clock Out</p>
                  <p className="font-mono text-sm font-bold text-gray-900 dark:text-white">
                    {record.clock_out
                      ? new Date(record.clock_out).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
                      : '--:--'}
                  </p>
                  {record.clock_out_status ? (
                    <Badge color={statusColor[record.clock_out_status] || 'gray'}>
                      {statusLabel[record.clock_out_status]}
                    </Badge>
                  ) : (
                    <span className="text-xs text-gray-300 dark:text-gray-600">Belum clock out</span>
                  )}
                </div>
              </div>

              {/* Reason */}
              {record.late_reason && (
                <div className="mt-2.5 p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                  <p className="text-xs text-yellow-700 dark:text-yellow-400">
                    <span className="font-semibold">Alasan terlambat:</span> {record.late_reason}
                  </p>
                </div>
              )}
              {record.early_leave_reason && (
                <div className="mt-2 p-2 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                  <p className="text-xs text-orange-700 dark:text-orange-400">
                    <span className="font-semibold">Alasan pulang cepat:</span> {record.early_leave_reason}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="btn-secondary text-sm px-3 py-1.5 disabled:opacity-40"
          >← Prev</button>
          <span className="text-sm text-gray-500">{page} / {totalPages}</span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="btn-secondary text-sm px-3 py-1.5 disabled:opacity-40"
          >Next →</button>
        </div>
      )}
    </div>
  )
}
