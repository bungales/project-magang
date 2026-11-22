import { useState } from 'react'
import { Download, FileSpreadsheet, Filter, CheckCircle } from 'lucide-react'
import { useAttendance } from '../../context/AttendanceContext'
import { useToast } from '../../components/ui/Toast'
import { SHIFTS, UNITS } from '../../lib/constants'

export default function AdminExport() {
  const { getFilteredAttendances, attendances } = useAttendance()
  const toast = useToast()
  const [filters, setFilters] = useState({ name: '', unit: '', date: '', shift: '', status: '' })
  const [exported, setExported] = useState(false)

  const setF = (k, v) => setFilters((f) => ({ ...f, [k]: v }))
  const data = getFilteredAttendances(filters)

  const handleExport = () => {
    if (data.length === 0) {
      toast.warning('Tidak ada data untuk diekspor.')
      return
    }

    const header = [
      'No', 'Nama', 'Unit Kerja', 'Area Kerja', 'Tanggal', 'Shift',
      'Jam Masuk', 'Jam Pulang', 'Status Clock In', 'Status Clock Out',
      'Metode Absensi', 'Alasan Terlambat', 'Detail Terlambat',
      'Alasan Pulang Cepat', 'Detail Pulang Cepat',
      'Status Verifikasi', 'Diinput Oleh', 'ID Absensi'
    ]

    const rows = data.map((r, i) => [
      i + 1,
      r.user_name,
      r.unit,
      r.area || '',
      r.date,
      SHIFTS[r.shift]?.label || r.shift,
      r.clock_in ? new Date(r.clock_in).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false }) : '',
      r.clock_out ? new Date(r.clock_out).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false }) : '',
      r.clock_in_status === 'late' ? 'Terlambat' : r.clock_in_status === 'ontime' ? 'Tepat Waktu' : '',
      r.clock_out_status === 'overtime' ? 'Lembur' : r.clock_out_status === 'early_leave' ? 'Pulang Cepat' : r.clock_out_status === 'ontime' ? 'Tepat Waktu' : '',
      r.method === 'qr' ? 'QR Code' : 'Manual',
      r.late_reason || '',
      r.late_reason_detail || '',
      r.early_leave_reason || '',
      r.early_leave_detail || '',
      r.verification_status === 'approved' ? 'Disetujui' : r.verification_status === 'rejected' ? 'Ditolak' : 'Menunggu Verifikasi',
      r.input_by || '',
      r.id,
    ])

    // Create CSV with BOM for Excel compatibility
    const bom = '\uFEFF'
    const csv = bom + [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\r\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `IPAS-Data-Kehadiran-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    setExported(true)
    toast.success(`${data.length} record berhasil diekspor ke CSV/Excel!`)
    setTimeout(() => setExported(false), 3000)
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Export Data</h1>
        <p className="text-sm text-gray-500 mt-0.5">Export data kehadiran ke format Excel/CSV</p>
      </div>

      {/* Preview stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{attendances.length}</p>
          <p className="text-xs text-gray-400 mt-0.5">Total Record</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">{data.length}</p>
          <p className="text-xs text-gray-400 mt-0.5">Akan Diekspor</p>
        </div>
        <div className="card p-4 text-center">
          <p className="text-2xl font-bold text-gray-900 dark:text-white">18</p>
          <p className="text-xs text-gray-400 mt-0.5">Kolom</p>
        </div>
      </div>

      {/* Filter */}
      <div className="card p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2">
          <Filter size={15} /> Filter Data
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="label">Nama</label>
            <input value={filters.name} onChange={(e) => setF('name', e.target.value)}
              placeholder="Filter nama..." className="input-field text-sm" />
          </div>
          <div>
            <label className="label">Unit Kerja</label>
            <select value={filters.unit} onChange={(e) => setF('unit', e.target.value)} className="input-field text-sm">
              <option value="">Semua Unit</option>
              {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Tanggal</label>
            <input type="date" value={filters.date} onChange={(e) => setF('date', e.target.value)} className="input-field text-sm" />
          </div>
          <div>
            <label className="label">Shift</label>
            <select value={filters.shift} onChange={(e) => setF('shift', e.target.value)} className="input-field text-sm">
              <option value="">Semua Shift</option>
              {Object.entries(SHIFTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
          </div>
        </div>
        <button onClick={() => setFilters({ name: '', unit: '', date: '', shift: '', status: '' })}
          className="text-xs text-gray-400 hover:text-gray-600 underline">
          Reset filter
        </button>
      </div>

      {/* Columns info */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Kolom yang Diekspor</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {['No', 'Nama', 'Unit Kerja', 'Area Kerja', 'Tanggal', 'Shift', 'Jam Masuk', 'Jam Pulang', 'Status CI', 'Status CO', 'Metode', 'Alasan Terlambat', 'Detail Terlambat', 'Alasan Pulang Cepat', 'Detail Pulang Cepat', 'Status Verifikasi', 'Diinput Oleh', 'ID Absensi'].map((col) => (
            <div key={col} className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300">
              <CheckCircle size={12} className="text-green-500 shrink-0" />
              {col}
            </div>
          ))}
        </div>
      </div>

      <button onClick={handleExport}
        className={`w-full py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2.5 transition-all duration-200 ${
          exported
            ? 'bg-green-500 text-white'
            : 'bg-primary-600 hover:bg-primary-700 text-white'
        }`}>
        {exported
          ? <><CheckCircle size={20} /> Berhasil Diekspor!</>
          : <><FileSpreadsheet size={20} /> Export {data.length} Record ke Excel/CSV</>
        }
      </button>

      <p className="text-xs text-gray-400 text-center">
        File akan disimpan dalam format CSV yang kompatibel dengan Microsoft Excel
      </p>
    </div>
  )
}
