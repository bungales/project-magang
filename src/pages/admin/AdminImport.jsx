import { useState, useRef } from 'react'
import {
  Upload, FileSpreadsheet, CheckCircle, AlertCircle,
  Download, Eye, EyeOff, Trash2, UserPlus, Info, X
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import { UNITS, AREAS } from '../../lib/constants'

// ─────────────────────────────────────────────────────────────
// Parser CSV / TSV sederhana (tanpa library eksternal)
// ─────────────────────────────────────────────────────────────
function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/)
  if (lines.length < 2) return { headers: [], rows: [] }

  const sep = lines[0].includes('\t') ? '\t' : ','
  const parseRow = (line) => {
    const cells = []
    let current = ''
    let inQuote = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (ch === '"') {
        if (inQuote && line[i + 1] === '"') { current += '"'; i++ }
        else inQuote = !inQuote
      } else if (ch === sep && !inQuote) {
        cells.push(current.trim())
        current = ''
      } else {
        current += ch
      }
    }
    cells.push(current.trim())
    return cells
  }

  const headers = parseRow(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, '_'))
  const rows = lines.slice(1).map((line) => {
    const cells = parseRow(line)
    const obj = {}
    headers.forEach((h, i) => { obj[h] = cells[i] || '' })
    return obj
  })
  return { headers, rows }
}

// Map header alias ke field standar
const FIELD_MAP = {
  nama: 'name', name: 'name',
  email: 'email',
  unit: 'unit', unit_kerja: 'unit',
  area: 'area', area_kerja: 'area',
  mulai: 'period_start', period_start: 'period_start', tanggal_mulai: 'period_start',
  selesai: 'period_end', period_end: 'period_end', tanggal_selesai: 'period_end',
  pic: 'pic', pembimbing: 'pic',
  instansi: 'institution', institution: 'institution', asal_instansi: 'institution',
}

function normalizeRow(raw) {
  const out = {}
  Object.keys(raw).forEach((k) => {
    const mapped = FIELD_MAP[k]
    if (mapped) out[mapped] = raw[k]
  })
  return out
}

// ─────────────────────────────────────────────────────────────
// Template download
// ─────────────────────────────────────────────────────────────
function downloadTemplate() {
  const header = ['Nama', 'Email', 'Unit Kerja', 'Area Kerja', 'Mulai', 'Selesai', 'PIC', 'Instansi']
  const example = [
    'Andi Pratama', 'andi@example.com', 'IT & Teknologi', 'Terminal 2',
    '2026-07-01', '2026-09-30', 'Pak Rudi', 'Universitas Riau'
  ]
  const bom = '\uFEFF'
  const csv = bom + [header, example]
    .map((row) => row.map((c) => `"${c}"`).join(','))
    .join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'INTERN-PASS-Template-Import.csv'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// ─────────────────────────────────────────────────────────────
// Komponen utama
// ─────────────────────────────────────────────────────────────
export default function AdminImport() {
  const { importInterns, deleteIntern, getAllInterns } = useAuth()
  const toast = useToast()
  const fileRef = useRef(null)

  const [phase, setPhase] = useState('idle') // idle | preview | result
  const [parsedRows, setParsedRows] = useState([])
  const [parseError, setParseError] = useState('')
  const [importResult, setImportResult] = useState(null)
  const [showPasswords, setShowPasswords] = useState(false)
  const [isDragging, setIsDragging] = useState(false)

  const interns = getAllInterns()

  // ── File parsing ─────────────────────────────────────────────
  const handleFile = (file) => {
    if (!file) return
    const ext = file.name.split('.').pop().toLowerCase()
    if (!['csv', 'tsv', 'txt'].includes(ext)) {
      setParseError('Format file tidak didukung. Gunakan CSV atau TSV.')
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target.result
      const { headers, rows } = parseCSV(text)
      if (rows.length === 0) {
        setParseError('File kosong atau format tidak dikenali.')
        return
      }
      const normalized = rows.map(normalizeRow).filter((r) => r.name || r.email)
      if (normalized.length === 0) {
        setParseError('Tidak ditemukan kolom Nama/Email. Pastikan menggunakan template yang disediakan.')
        return
      }
      setParseError('')
      setParsedRows(normalized)
      setPhase('preview')
    }
    reader.readAsText(file, 'UTF-8')
  }

  const handleInputChange = (e) => handleFile(e.target.files[0])
  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    handleFile(e.dataTransfer.files[0])
  }

  // ── Import confirm ───────────────────────────────────────────
  const handleImport = () => {
    const result = importInterns(parsedRows)
    setImportResult(result)
    setPhase('result')
    if (result.added > 0) toast.success(`${result.added} akun berhasil dibuat!`)
    if (result.skipped > 0) toast.warning(`${result.skipped} baris dilewati.`)
  }

  const handleReset = () => {
    setPhase('idle')
    setParsedRows([])
    setParseError('')
    setImportResult(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  const handleDeleteIntern = (id) => {
    if (!window.confirm('Hapus akun intern ini? Aksi tidak dapat dibatalkan.')) return
    deleteIntern(id)
    toast.success('Akun intern dihapus.')
  }

  // ── Render ───────────────────────────────────────────────────
  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Import Data Magang</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Import data peserta magang dari file Excel/CSV. Setelah diimport, peserta cukup login menggunakan email dan password yang digenerate otomatis.
        </p>
      </div>

      {/* Info alur */}
      <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-800">
        <Info size={16} className="text-blue-500 mt-0.5 shrink-0" />
        <div className="text-xs text-blue-700 dark:text-blue-300 space-y-1">
          <p className="font-semibold">Alur registrasi:</p>
          <ol className="list-decimal list-inside space-y-0.5 text-blue-600 dark:text-blue-400">
            <li>Admin unduh template → isi data peserta magang di Excel</li>
            <li>Simpan sebagai CSV → upload di halaman ini</li>
            <li>Preview data → konfirmasi import</li>
            <li>Sistem buat akun otomatis — peserta cukup login dengan email &amp; password yang tertera</li>
          </ol>
        </div>
      </div>

      {/* Template download */}
      <div className="card p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="flex-1">
          <p className="text-sm font-semibold text-gray-800 dark:text-white">Template Import</p>
          <p className="text-xs text-gray-400 mt-0.5">
            Unduh template CSV, isi data magang (nama, email, unit, area, periode, PIC, instansi), lalu upload kembali.
          </p>
        </div>
        <button
          onClick={downloadTemplate}
          className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-xl transition-colors shrink-0"
        >
          <Download size={16} /> Unduh Template
        </button>
      </div>

      {/* Upload area */}
      {phase === 'idle' && (
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
          className={`card p-10 text-center cursor-pointer transition-all border-2 border-dashed ${
            isDragging
              ? 'border-primary-400 bg-primary-50 dark:bg-primary-900/20'
              : 'border-gray-200 dark:border-gray-700 hover:border-primary-300 hover:bg-gray-50 dark:hover:bg-gray-800/50'
          }`}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.tsv,.txt"
            onChange={handleInputChange}
            className="hidden"
          />
          <Upload size={36} className={`mx-auto mb-3 ${isDragging ? 'text-primary-500' : 'text-gray-300 dark:text-gray-600'}`} />
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            {isDragging ? 'Lepas file di sini' : 'Klik atau drag & drop file CSV'}
          </p>
          <p className="text-xs text-gray-400 mt-1">Format: .csv, .tsv — maks 5 MB</p>
          {parseError && (
            <div className="mt-4 flex items-center gap-2 justify-center text-red-500">
              <AlertCircle size={15} />
              <p className="text-sm">{parseError}</p>
            </div>
          )}
        </div>
      )}

      {/* Preview */}
      {phase === 'preview' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              Preview — {parsedRows.length} baris ditemukan
            </p>
            <button onClick={handleReset} className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1">
              <X size={13} /> Ganti file
            </button>
          </div>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr className="text-gray-400 uppercase tracking-wide">
                    <th className="text-left px-3 py-2.5 font-medium">#</th>
                    <th className="text-left px-3 py-2.5 font-medium">Nama</th>
                    <th className="text-left px-3 py-2.5 font-medium">Email</th>
                    <th className="text-left px-3 py-2.5 font-medium">Unit</th>
                    <th className="text-left px-3 py-2.5 font-medium">Area</th>
                    <th className="text-left px-3 py-2.5 font-medium">Periode</th>
                    <th className="text-left px-3 py-2.5 font-medium">PIC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {parsedRows.map((row, i) => {
                    const hasError = !row.name || !row.email
                    return (
                      <tr key={i} className={hasError ? 'bg-red-50 dark:bg-red-900/10' : 'hover:bg-gray-50 dark:hover:bg-gray-700/30'}>
                        <td className="px-3 py-2 text-gray-400">{i + 1}</td>
                        <td className="px-3 py-2 font-medium text-gray-900 dark:text-white">
                          {row.name || <span className="text-red-400 italic">— kosong —</span>}
                        </td>
                        <td className="px-3 py-2 text-gray-500 dark:text-gray-400">
                          {row.email || <span className="text-red-400 italic">— kosong —</span>}
                        </td>
                        <td className="px-3 py-2 text-gray-500 dark:text-gray-400">{row.unit || '-'}</td>
                        <td className="px-3 py-2 text-gray-500 dark:text-gray-400">{row.area || '-'}</td>
                        <td className="px-3 py-2 text-gray-400 font-mono whitespace-nowrap">
                          {row.period_start && row.period_end
                            ? `${row.period_start} – ${row.period_end}`
                            : '-'}
                        </td>
                        <td className="px-3 py-2 text-gray-400">{row.pic || '-'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleImport}
              className="flex-1 py-3 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors"
            >
              <UserPlus size={17} /> Konfirmasi Import {parsedRows.length} Akun
            </button>
            <button
              onClick={handleReset}
              className="px-5 py-3 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 text-sm font-medium rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {/* Result */}
      {phase === 'result' && importResult && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="card p-4 text-center">
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">{importResult.added}</p>
              <p className="text-xs text-gray-400 mt-0.5">Akun Dibuat</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-2xl font-bold text-yellow-500">{importResult.skipped}</p>
              <p className="text-xs text-gray-400 mt-0.5">Dilewati</p>
            </div>
            <div className="card p-4 text-center">
              <p className="text-2xl font-bold text-gray-700 dark:text-white">{importResult.added + importResult.skipped}</p>
              <p className="text-xs text-gray-400 mt-0.5">Total Baris</p>
            </div>
          </div>

          {importResult.errors.length > 0 && (
            <div className="card p-4 space-y-2">
              <p className="text-sm font-semibold text-yellow-600 dark:text-yellow-400 flex items-center gap-1.5">
                <AlertCircle size={15} /> Peringatan
              </p>
              <ul className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
                {importResult.errors.map((e, i) => <li key={i}>• {e}</li>)}
              </ul>
            </div>
          )}

          {/* Tabel akun yang baru dibuat + password default */}
          {importResult.importedUsers.length > 0 && (
            <div className="card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Akun Baru — Simpan Password Ini!
                </p>
                <button
                  onClick={() => setShowPasswords(!showPasswords)}
                  className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1"
                >
                  {showPasswords ? <EyeOff size={13} /> : <Eye size={13} />}
                  {showPasswords ? 'Sembunyikan' : 'Tampilkan'} password
                </button>
              </div>
              <p className="text-xs text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20 p-2.5 rounded-lg">
                ⚠ Password default hanya ditampilkan sekali. Catat dan bagikan ke masing-masing peserta magang.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50 dark:bg-gray-700/50">
                    <tr className="text-gray-400 uppercase tracking-wide">
                      <th className="text-left px-3 py-2 font-medium">Nama</th>
                      <th className="text-left px-3 py-2 font-medium">Email</th>
                      <th className="text-left px-3 py-2 font-medium">Password Default</th>
                      <th className="text-left px-3 py-2 font-medium">ID Magang</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                    {importResult.importedUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                        <td className="px-3 py-2 font-medium text-gray-900 dark:text-white">{u.profile.name}</td>
                        <td className="px-3 py-2 text-gray-500 dark:text-gray-400">{u.email}</td>
                        <td className="px-3 py-2 font-mono">
                          {showPasswords
                            ? <span className="text-primary-600 dark:text-primary-400">{u.password}</span>
                            : <span className="text-gray-300">••••••</span>}
                        </td>
                        <td className="px-3 py-2 text-gray-400 font-mono">{u.profile.intern_id}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <button
            onClick={handleReset}
            className="btn-secondary text-sm flex items-center gap-2"
          >
            <Upload size={15} /> Import File Lain
          </button>
        </div>
      )}

      {/* Daftar intern yang sudah ada */}
      <div className="card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
            Peserta Magang Terdaftar ({interns.length})
          </h2>
        </div>
        {interns.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Belum ada peserta terdaftar.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-gray-50 dark:bg-gray-700/50">
                <tr className="text-gray-400 uppercase tracking-wide">
                  <th className="text-left px-3 py-2.5 font-medium">Nama</th>
                  <th className="text-left px-3 py-2.5 font-medium">ID</th>
                  <th className="text-left px-3 py-2.5 font-medium">Unit</th>
                  <th className="text-left px-3 py-2.5 font-medium">PIC</th>
                  <th className="text-left px-3 py-2.5 font-medium">Periode</th>
                  <th className="px-3 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {interns.map((intern) => (
                  <tr key={intern.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30">
                    <td className="px-3 py-2 font-medium text-gray-900 dark:text-white">{intern.name}</td>
                    <td className="px-3 py-2 font-mono text-gray-400">{intern.intern_id}</td>
                    <td className="px-3 py-2 text-gray-500 dark:text-gray-400">{intern.unit || '-'}</td>
                    <td className="px-3 py-2 text-gray-400">{intern.pic || '-'}</td>
                    <td className="px-3 py-2 text-gray-400 font-mono whitespace-nowrap">
                      {intern.period_start && intern.period_end
                        ? `${intern.period_start} – ${intern.period_end}`
                        : '-'}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {/* Hanya intern yang di-import (bukan mock) yang bisa dihapus */}
                      {intern.id.startsWith('intern-') && !intern.id.includes('001') && (
                        <button
                          onClick={() => handleDeleteIntern(intern.id)}
                          className="p-1.5 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                          title="Hapus akun"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
