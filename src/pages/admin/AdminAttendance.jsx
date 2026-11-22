import { useState } from 'react'
import { Search, Filter, Download, Calendar, Clock, ChevronDown } from 'lucide-react'
import { useAttendance } from '../../context/AttendanceContext'
import { useAuth } from '../../context/AuthContext'
import Badge from '../../components/ui/Badge'
import { SHIFTS, UNITS } from '../../lib/constants'
import { formatTime } from '../../lib/utils'

const statusColor = { ontime: 'green', late: 'yellow', early_leave: 'yellow', overtime: 'blue', pending: 'gray', approved: 'green', rejected: 'red' }
const statusLabel = { ontime: 'Tepat Waktu', late: 'Terlambat', early_leave: 'Pulang Cepat', overtime: 'Lembur', pending: 'Pending', approved: 'Disetujui', rejected: 'Ditolak' }

export default function AdminAttendance() {
  const { getFilteredAttendances } = useAttendance()
  const [filters, setFilters] = useState({ name: '', unit: '', date: '', shift: '', status: '' })
  const [page, setPage] = useState(1)
  const [showFilters, setShowFilters] = useState(false)
  const PER_PAGE = 15

  const setFilter = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1) }

  const data = getFilteredAttendances(filters).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  const totalPages = Math.ceil(data.length / PER_PAGE)
  const paged = data.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  const exportCsv = () => {
    const header = ['Nama', 'Unit', 'Area', 'Tanggal', 'Shift', 'Clock In', 'Clock Out', 'Status CI', 'Status CO', 'Metode', 'Verifikasi', 'Alasan Terlambat', 'Input Oleh']
    const rows = data.map((r) => [
      r.user_name, r.unit, r.area, r.date,
      SHIFTS[r.shift]?.label || r.shift,
      r.clock_in ? new Date(r.clock_in).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false }) : '',
      r.clock_out ? new Date(r.clock_out).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false }) : '',
      statusLabel[r.clock_in_status] || '',
      statusLabel[r.clock_out_status] || '',
      r.method === 'qr' ? 'QR Code' : 'Manual',
      statusLabel[r.verification_status] || '',
      r.late_reason || '',
      r.input_by || '',
    ])
    const csv = [header, ...rows].map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `IPAS-Absensi-${new Date().toISOString().slice(0, 10)}.csv`; a.click()
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Data Kehadiran</h1>
          <p className="text-sm text-gray-500 mt-0.5">{data.length} record ditemukan</p>
        </div>
        <button onClick={exportCsv} className="btn-secondary flex items-center gap-2 text-sm">
          <Download size={16} /> Export CSV
        </button>
      </div>

      {/* Search bar */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={filters.name} onChange={(e) => setFilter('name', e.target.value)}
            placeholder="Cari nama..." className="input-field pl-9 text-sm" />
        </div>
        <button onClick={() => setShowFilters(!showFilters)}
          className={`btn-secondary flex items-center gap-2 text-sm ${showFilters ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600' : ''}`}>
          <Filter size={15} /> Filter <ChevronDown size={14} className={`transition-transform ${showFilters ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="card p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 animate-slide-up">
          <div>
            <label className="label text-xs">Unit</label>
            <select value={filters.unit} onChange={(e) => setFilter('unit', e.target.value)} className="input-field text-sm">
              <option value="">Semua Unit</option>
              {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          <div>
            <label className="label text-xs">Tanggal</label>
            <input type="date" value={filters.date} onChange={(e) => setFilter('date', e.target.value)} className="input-field text-sm" />
          </div>
          <div>
            <label className="label text-xs">Shift</label>
            <select value={filters.shift} onChange={(e) => setFilter('shift', e.target.value)} className="input-field text-sm">
              <option value="">Semua Shift</option>
              {Object.entries(SHIFTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
          </div>
          <div>
            <label className="label text-xs">Status Verifikasi</label>
            <select value={filters.status} onChange={(e) => setFilter('status', e.target.value)} className="input-field text-sm">
              <option value="">Semua Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Disetujui</option>
              <option value="rejected">Ditolak</option>
            </select>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr className="text-xs text-gray-400 uppercase tracking-wide">
                {['Nama', 'Unit', 'Shift', 'Clock In', 'Clock Out', 'Status', 'Metode', 'Verifikasi', 'Diinput Oleh'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 font-medium whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {paged.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900 dark:text-white">{r.user_name}</p>
                    <p className="text-xs text-gray-400">{r.date}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400 text-xs whitespace-nowrap">{r.unit}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded whitespace-nowrap">
                      {SHIFTS[r.shift]?.label || r.shift}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs">{r.clock_in ? new Date(r.clock_in).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : '-'}</p>
                    <Badge color={statusColor[r.clock_in_status] || 'gray'}>
                      {statusLabel[r.clock_in_status] || '-'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs">{r.clock_out ? new Date(r.clock_out).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : '-'}</p>
                    {r.clock_out_status && <Badge color={statusColor[r.clock_out_status] || 'gray'}>{statusLabel[r.clock_out_status]}</Badge>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="space-y-0.5">
                      {r.late_reason && <p className="text-xs text-yellow-600 dark:text-yellow-400 truncate max-w-32">{r.late_reason}</p>}
                      {r.early_leave_reason && <p className="text-xs text-orange-500 truncate max-w-32">{r.early_leave_reason}</p>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge color={r.method === 'qr' ? 'blue' : 'gray'}>{r.method === 'qr' ? 'QR Code' : 'Manual'}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge color={statusColor[r.verification_status] || 'gray'}>
                      {statusLabel[r.verification_status] || '-'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400">{r.input_by}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {paged.length === 0 && (
            <div className="text-center py-12">
              <Calendar size={40} className="mx-auto text-gray-200 dark:text-gray-600 mb-2" />
              <p className="text-sm text-gray-400">Tidak ada data</p>
            </div>
          )}
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary text-sm px-3 py-1.5">← Prev</button>
          <span className="text-sm text-gray-500">Hal {page} / {totalPages}</span>
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-secondary text-sm px-3 py-1.5">Next →</button>
        </div>
      )}
    </div>
  )
}
