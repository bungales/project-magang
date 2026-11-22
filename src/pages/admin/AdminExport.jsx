import { useState } from 'react'
import { Download, FileSpreadsheet, Filter, CheckCircle, BarChart2 } from 'lucide-react'
import { useAttendance } from '../../context/AttendanceContext'
import { useToast } from '../../components/ui/Toast'
import { SHIFTS, UNITS } from '../../lib/constants'

// ─────────────────────────────────────────────────────────────
// Helper: hitung ringkasan per user dari data yang difilter
// ─────────────────────────────────────────────────────────────
function buildSummary(data) {
  const map = {}
  data.forEach((r) => {
    if (!map[r.user_id]) {
      map[r.user_id] = {
        user_id: r.user_id,
        user_name: r.user_name,
        unit: r.unit,
        hadir: 0,
        sakit: 0,
        izin: 0,
        terlambat: 0,
        pulang_cepat: 0,
      }
    }
    const type = r.attendance_type || 'hadir'
    if (type === 'hadir') map[r.user_id].hadir++
    else if (type === 'sakit') map[r.user_id].sakit++
    else if (type === 'izin') map[r.user_id].izin++

    if (r.clock_in_status === 'late') map[r.user_id].terlambat++
    if (r.clock_out_status === 'early_leave') map[r.user_id].pulang_cepat++
  })
  return Object.values(map)
}

export default function AdminExport() {
  const { getFilteredAttendances, attendances } = useAttendance()
  const toast = useToast()
  const [filters, setFilters] = useState({ name: '', unit: '', date: '', shift: '', status: '' })
  const [exported, setExported] = useState(false)
  const [exportMode, setExportMode] = useState('detail') // 'detail' | 'rekap'

  const setF = (k, v) => setFilters((f) => ({ ...f, [k]: v }))
  const data = getFilteredAttendances(filters)
  const summary = buildSummary(data)

  // ── Export detail (semua record) ─────────────────────────────
  const exportDetail = () => {
    const header = [
      'No', 'Nama', 'Unit Kerja', 'Area Kerja', 'Tanggal', 'Shift',
      'Jam Masuk', 'Jam Pulang', 'Status Clock In', 'Status Clock Out',
      'Jenis Kehadiran', 'Metode Absensi',
      'Alasan Terlambat', 'Detail Terlambat',
      'Alasan Pulang Cepat', 'Detail Pulang Cepat',
      'Status Verifikasi', 'Diinput Oleh', 'ID Absensi',
    ]

    const rows = data.map((r, i) => [
      i + 1,
      r.user_name,
      r.unit,
      r.area || '',
      r.date,
      SHIFTS[r.shift]?.label || r.shift,
      r.clock_in
        ? new Date(r.clock_in).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false })
        : '',
      r.clock_out
        ? new Date(r.clock_out).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false })
        : '',
      r.clock_in_status === 'late' ? 'Terlambat' : r.clock_in_status === 'ontime' ? 'Tepat Waktu' : '',
      r.clock_out_status === 'overtime'
        ? 'Lembur'
        : r.clock_out_status === 'early_leave'
        ? 'Pulang Cepat'
        : r.clock_out_status === 'ontime'
        ? 'Tepat Waktu'
        : '',
      r.attendance_type === 'sakit'
        ? 'Sakit'
        : r.attendance_type === 'izin'
        ? 'Izin'
        : 'Hadir',
      r.method === 'qr' ? 'QR Code' : 'Manual',
      r.late_reason || '',
      r.late_reason_detail || '',
      r.early_leave_reason || '',
      r.early_leave_detail || '',
      r.verification_status === 'approved'
        ? 'Disetujui'
        : r.verification_status === 'rejected'
        ? 'Ditolak'
        : 'Menunggu Verifikasi',
      r.input_by || '',
      r.id,
    ])

    return { header, rows, filename: `IPAS-Detail-Kehadiran-${new Date().toISOString().slice(0, 10)}.csv` }
  }

  // ── Export rekap (1 baris per user, berisi total) ────────────
  const exportRekap = () => {
    const header = [
      'No', 'Nama', 'Unit Kerja',
      'Total Hadir', 'Total Sakit', 'Total Izin',
      'Total Kehadiran', 'Total Terlambat', 'Total Pulang Cepat',
    ]

    const rows = summary.map((s, i) => [
      i + 1,
      s.user_name,
      s.unit,
      s.hadir,
      s.sakit,
      s.izin,
      s.hadir + s.sakit + s.izin,
      s.terlambat,
      s.pulang_cepat,
    ])

    // Baris total keseluruhan
    const totalHadir = summary.reduce((acc, s) => acc + s.hadir, 0)
    const totalSakit = summary.reduce((acc, s) => acc + s.sakit, 0)
    const totalIzin = summary.reduce((acc, s) => acc + s.izin, 0)
    rows.push([
      '', 'TOTAL', '',
      totalHadir, totalSakit, totalIzin,
      totalHadir + totalSakit + totalIzin,
      summary.reduce((acc, s) => acc + s.terlambat, 0),
      summary.reduce((acc, s) => acc + s.pulang_cepat, 0),
    ])

    return { header, rows, filename: `IPAS-Rekap-Kehadiran-${new Date().toISOString().slice(0, 10)}.csv` }
  }

  const handleExport = () => {
    if (data.length === 0) {
      toast.warning('Tidak ada data untuk diekspor.')
      return
    }

    const { header, rows, filename } = exportMode === 'rekap' ? exportRekap() : exportDetail()

    const bom = '\uFEFF'
    const csv =
      bom +
      [header, ...rows]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\r\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    setExported(true)
    const count = exportMode === 'rekap' ? summary.length : data.length
    toast.success(`${count} record berhasil diekspor ke CSV/Excel!`)
    setTimeout(() => setExported(false), 3000)
  }

  // Ringkasan agregat untuk preview
  const totalHadir = summary.reduce((acc, s) => acc + s.hadir, 0)
  const totalSakit = summary.reduce((acc, s) => acc + s.sakit, 0)
  const totalIzin = summary.reduce((acc, s) => acc + s.izin, 0)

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
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{summary.length}</p>
          <p className="text-xs text-gray-400 mt-0.5">Peserta Magang</p>
        </div>
      </div>

      {/* Ringkasan hadir/sakit/izin */}
      {data.length > 0 && (
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-2 mb-4">
            <BarChart2 size={15} /> Ringkasan Kehadiran
          </h2>
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-xl">
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">{totalHadir}</p>
              <p className="text-xs text-green-700 dark:text-green-300 font-medium mt-0.5">Hadir</p>
            </div>
            <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{totalSakit}</p>
              <p className="text-xs text-blue-700 dark:text-blue-300 font-medium mt-0.5">Sakit</p>
            </div>
            <div className="text-center p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-xl">
              <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{totalIzin}</p>
              <p className="text-xs text-yellow-700 dark:text-yellow-300 font-medium mt-0.5">Izin</p>
            </div>
          </div>
        </div>
      )}

      {/* Jenis export */}
      <div className="card p-5 space-y-3">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Jenis Export</h2>
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setExportMode('detail')}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              exportMode === 'detail'
                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                : 'border-gray-100 dark:border-gray-700 hover:border-gray-200'
            }`}
          >
            <p className={`text-sm font-semibold ${exportMode === 'detail' ? 'text-primary-600 dark:text-primary-400' : 'text-gray-700 dark:text-gray-300'}`}>
              Data Detail
            </p>
            <p className="text-xs text-gray-400 mt-1">Semua record per hari, lengkap dengan jam masuk/pulang</p>
          </button>
          <button
            onClick={() => setExportMode('rekap')}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              exportMode === 'rekap'
                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                : 'border-gray-100 dark:border-gray-700 hover:border-gray-200'
            }`}
          >
            <p className={`text-sm font-semibold ${exportMode === 'rekap' ? 'text-primary-600 dark:text-primary-400' : 'text-gray-700 dark:text-gray-300'}`}>
              Rekap per Orang
            </p>
            <p className="text-xs text-gray-400 mt-1">Total hadir, sakit, izin per peserta magang</p>
          </button>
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
            <input
              value={filters.name}
              onChange={(e) => setF('name', e.target.value)}
              placeholder="Filter nama..."
              className="input-field text-sm"
            />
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
        <button
          onClick={() => setFilters({ name: '', unit: '', date: '', shift: '', status: '' })}
          className="text-xs text-gray-400 hover:text-gray-600 underline"
        >
          Reset filter
        </button>
      </div>

      {/* Kolom yang diekspor */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
          Kolom yang Diekspor — {exportMode === 'rekap' ? 'Rekap' : 'Detail'}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {(exportMode === 'rekap'
            ? ['No', 'Nama', 'Unit Kerja', 'Total Hadir', 'Total Sakit', 'Total Izin', 'Total Kehadiran', 'Total Terlambat', 'Total Pulang Cepat']
            : ['No', 'Nama', 'Unit Kerja', 'Area Kerja', 'Tanggal', 'Shift', 'Jam Masuk', 'Jam Pulang', 'Status CI', 'Status CO', 'Jenis Kehadiran', 'Metode', 'Alasan Terlambat', 'Detail Terlambat', 'Alasan Pulang Cepat', 'Detail Pulang Cepat', 'Status Verifikasi', 'Diinput Oleh', 'ID Absensi']
          ).map((col) => (
            <div key={col} className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300">
              <CheckCircle size={12} className="text-green-500 shrink-0" />
              {col}
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={handleExport}
        className={`w-full py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2.5 transition-all duration-200 ${
          exported
            ? 'bg-green-500 text-white'
            : 'bg-primary-600 hover:bg-primary-700 text-white'
        }`}
      >
        {exported ? (
          <><CheckCircle size={20} /> Berhasil Diekspor!</>
        ) : (
          <>
            <FileSpreadsheet size={20} />
            Export {exportMode === 'rekap' ? `Rekap ${summary.length} Peserta` : `${data.length} Record`} ke Excel/CSV
          </>
        )}
      </button>

      <p className="text-xs text-gray-400 text-center">
        File akan disimpan dalam format CSV yang kompatibel dengan Microsoft Excel
      </p>
    </div>
  )
}
