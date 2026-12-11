import { useState, useEffect } from 'react'
import { Search, Filter, Download, Calendar, ChevronDown, Camera, X, Image as ImageIcon } from 'lucide-react'
import { useAttendance } from '../../context/AttendanceContext'
import Badge from '../../components/ui/Badge'
import { SHIFTS, UNITS } from '../../lib/constants'

const statusColor = { ontime: 'green', late: 'yellow', early_leave: 'yellow', overtime: 'blue', pending: 'gray', approved: 'green', rejected: 'red' }
const statusLabel = { ontime: 'Tepat Waktu', late: 'Terlambat', early_leave: 'Pulang Cepat', overtime: 'Lembur', pending: 'Pending', approved: 'Disetujui', rejected: 'Ditolak' }

export default function AdminAttendance() {
  const { getFilteredAttendances } = useAttendance()
  const [filters, setFilters] = useState({ name: '', unit: '', date: '', shift: '', status: '' })
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [showFilters, setShowFilters] = useState(false)
  const [previewRecord, setPreviewRecord] = useState(null)
  const PER_PAGE = 15

  const setFilter = (k, v) => {
    setFilters((f) => ({ ...f, [k]: v }))
    setPage(1)
  }

  useEffect(() => {
    let active = true

    const loadAttendances = async () => {
      try {
        setLoading(true)
        const res = await getFilteredAttendances(filters)
        if (!active) return
        const list = Array.isArray(res) ? res : []
        const sorted = [...list].sort(
          (a, b) => new Date(b.created_at) - new Date(a.created_at)
        )
        setRecords(sorted)
      } catch (err) {
        console.error('Gagal memuat data kehadiran:', err)
        if (active) setRecords([])
      } finally {
        if (active) setLoading(false)
      }
    }

    loadAttendances()

    return () => {
      active = false
    }
  }, [filters, getFilteredAttendances])

  const totalPages = Math.ceil(records.length / PER_PAGE)
  const paged = records.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  const exportCsv = () => {
    const header = [
      'Nama',
      'Unit',
      'Tanggal',
      'Shift',
      'Clock In',
      'Clock Out',
      'Status CI',
      'Status CO',
      'Metode',
      'Verifikasi',
      'Alasan Terlambat',
      'Alasan Pulang Cepat',
      'Diinput Oleh',
    ]
    const rows = records.map((r) => [
      r.user_name,
      r.unit,
      r.date,
      SHIFTS[r.shift]?.label || r.shift,
      r.clock_in ? new Date(r.clock_in).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false }) : '',
      r.clock_out ? new Date(r.clock_out).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false }) : '',
      statusLabel[r.clock_in_status] || '',
      statusLabel[r.clock_out_status] || '',
      r.method === 'qr' ? 'QR Code' : 'Manual',
      statusLabel[r.verification_status] || '',
      r.late_reason_detail || r.late_reason || '',
      r.early_leave_detail || r.early_leave_reason || '',
      r.input_by || '',
    ])
    const csv = [header, ...rows].map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `IPAS-Absensi-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Data Kehadiran</h1>
          <p className="text-sm text-gray-500 mt-0.5">{records.length} record ditemukan</p>
        </div>
        <button onClick={exportCsv} className="btn-secondary flex items-center gap-2 text-sm">
          <Download size={16} /> Export CSV
        </button>
      </div>

      {/* Search bar */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={filters.name}
            onChange={(e) => setFilter('name', e.target.value)}
            placeholder="Cari nama..."
            className="input-field pl-9 text-sm"
          />
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`btn-secondary flex items-center gap-2 text-sm ${showFilters ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600' : ''}`}
        >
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
              {UNITS.map((u) => <option key={u.code} value={u.label}>{u.code} — {u.label}</option>)}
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
                {['Nama', 'Unit', 'Shift', 'Clock In', 'Clock Out', 'Foto Bukti', 'Keterangan / Alasan', 'Verifikasi'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 font-medium whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-sm text-gray-400">
                    Memuat data kehadiran...
                  </td>
                </tr>
              ) : (
                paged.map((r) => {
                  const hasPhoto = Boolean(r.clock_in_photo || r.clock_out_photo)
                  return (
                    <tr key={r.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900 dark:text-white">{r.user_name}</p>
                        <p className="text-xs text-gray-400">{r.date}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-500 dark:text-gray-400 text-xs whitespace-nowrap">{r.unit || '-'}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded whitespace-nowrap">
                          {SHIFTS[r.shift]?.label || r.shift_label || r.shift}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs">
                          {r.clock_in ? new Date(r.clock_in).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : '-'}
                        </p>
                        <Badge color={statusColor[r.clock_in_status] || 'gray'}>
                          {statusLabel[r.clock_in_status] || '-'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs">
                          {r.clock_out ? new Date(r.clock_out).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : '-'}
                        </p>
                        {r.clock_out_status && (
                          <Badge color={statusColor[r.clock_out_status] || 'gray'}>
                            {statusLabel[r.clock_out_status]}
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {hasPhoto ? (
                          <button
                            type="button"
                            onClick={() => setPreviewRecord(r)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-primary-50 text-primary-700 hover:bg-primary-100 dark:bg-primary-900/30 dark:text-primary-300 transition-colors"
                          >
                            <Camera size={13} /> Lihat Foto
                          </button>
                        ) : (
                          <span className="text-xs text-gray-400">Tidak ada foto</span>
                        )}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <div className="space-y-1">
                          {r.late_reason && (
                            <p className="text-xs text-yellow-700 dark:text-yellow-400">
                              <span className="font-semibold">Terlambat:</span> {r.late_reason}
                              {r.late_reason_detail ? ` (${r.late_reason_detail})` : ''}
                            </p>
                          )}
                          {r.early_leave_reason && (
                            <p className="text-xs text-orange-600 dark:text-orange-400">
                              <span className="font-semibold">Pulang Cepat:</span> {r.early_leave_reason}
                              {r.early_leave_detail ? ` (${r.early_leave_detail})` : ''}
                            </p>
                          )}
                          {!r.late_reason && !r.early_leave_reason && r.keterangan && (
                            <p className="text-xs text-gray-500">{r.keterangan}</p>
                          )}
                          {!r.late_reason && !r.early_leave_reason && !r.keterangan && (
                            <span className="text-xs text-gray-400">-</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge color={statusColor[r.verification_status] || 'gray'}>
                          {statusLabel[r.verification_status] || '-'}
                        </Badge>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
          {!loading && paged.length === 0 && (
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

      {/* Modal Preview Foto Bukti Absensi */}
      {previewRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-gray-800 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-700 pb-3">
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white">{previewRecord.user_name}</h3>
                <p className="text-xs text-gray-500">
                  {previewRecord.date} · {SHIFTS[previewRecord.shift]?.label || previewRecord.shift}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewRecord(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Foto Clock In */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Foto Clock In ({previewRecord.clock_in ? new Date(previewRecord.clock_in).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : '-'})
                </p>
                {previewRecord.clock_in_photo ? (
                  <img
                    src={previewRecord.clock_in_photo}
                    alt="Foto Clock In"
                    className="w-full aspect-4/3 object-cover rounded-xl border border-gray-200 dark:border-gray-700"
                  />
                ) : (
                  <div className="w-full aspect-4/3 rounded-xl border border-dashed border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center text-gray-400 text-xs gap-1">
                    <ImageIcon size={24} />
                    <span>Tidak ada foto</span>
                  </div>
                )}
              </div>

              {/* Foto Clock Out */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Foto Clock Out ({previewRecord.clock_out ? new Date(previewRecord.clock_out).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : 'Belum Clock Out'})
                </p>
                {previewRecord.clock_out_photo ? (
                  <img
                    src={previewRecord.clock_out_photo}
                    alt="Foto Clock Out"
                    className="w-full aspect-4/3 object-cover rounded-xl border border-gray-200 dark:border-gray-700"
                  />
                ) : (
                  <div className="w-full aspect-4/3 rounded-xl border border-dashed border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center text-gray-400 text-xs gap-1">
                    <ImageIcon size={24} />
                    <span>Tidak ada foto</span>
                  </div>
                )}
              </div>
            </div>

            {(previewRecord.late_reason || previewRecord.early_leave_reason) && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 text-xs space-y-1">
                {previewRecord.late_reason && (
                  <p className="text-amber-800 dark:text-amber-300">
                    <strong>Alasan Terlambat:</strong> {previewRecord.late_reason}
                    {previewRecord.late_reason_detail ? ` — ${previewRecord.late_reason_detail}` : ''}
                  </p>
                )}
                {previewRecord.early_leave_reason && (
                  <p className="text-orange-800 dark:text-orange-300">
                    <strong>Alasan Pulang Cepat:</strong> {previewRecord.early_leave_reason}
                    {previewRecord.early_leave_detail ? ` — ${previewRecord.early_leave_detail}` : ''}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}