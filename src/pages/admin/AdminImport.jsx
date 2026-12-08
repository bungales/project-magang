import { useState, useRef, useEffect, useCallback } from 'react'
import * as XLSX from 'xlsx'
import { Upload, Download, CheckCircle, AlertCircle, UserPlus, X, Info, Trash2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'

// ─────────────────────────────────────────────────────────────
// Kolom yang dibaca dari file xlsx
// ─────────────────────────────────────────────────────────────
// Header template: Nama | Asal Sekolah/Universitas | Unit | Periode Mulai | Periode Selesai

const FIELD_MAP = {
  'nama': 'name',
  'name': 'name',
  'asal sekolah/universitas': 'institution',
  'asal sekolah': 'institution',
  'universitas': 'institution',
  'institution': 'institution',
  'instansi': 'institution',
  'unit': 'unit',
  'unit kerja': 'unit',
  'periode mulai': 'period_start',
  'mulai': 'period_start',
  'period_start': 'period_start',
  'tanggal mulai': 'period_start',
  'periode selesai': 'period_end',
  'selesai': 'period_end',
  'period_end': 'period_end',
  'tanggal selesai': 'period_end',
}

function normalizeDateValue(val) {
  if (val === null || val === undefined || val === '') return ''
  // Jika Excel menyimpan tanggal sebagai angka serial (misal 46204)
  if (typeof val === 'number' && val > 20000) {
    const parsed = XLSX.SSF.parse_date_code(val)
    if (parsed && parsed.y && parsed.m && parsed.d) {
      const mm = String(parsed.m).padStart(2, '0')
      const dd = String(parsed.d).padStart(2, '0')
      return `${parsed.y}-${mm}-${dd}`
    }
  }
  return String(val).trim()
}

function normalizeRow(raw) {
  const out = {}
  Object.keys(raw).forEach((k) => {
    const mapped = FIELD_MAP[k.toLowerCase().trim()]
    if (!mapped) return
    if (mapped === 'period_start' || mapped === 'period_end') {
      out[mapped] = normalizeDateValue(raw[k])
    } else {
      out[mapped] = String(raw[k] ?? '').trim()
    }
  })
  return out
}

// ─────────────────────────────────────────────────────────────
// Download template .xlsx
// ─────────────────────────────────────────────────────────────
function downloadTemplate() {
  const header = ['Nama', 'Asal Sekolah/Universitas', 'Unit', 'Periode Mulai', 'Periode Selesai']
  const example = ['Andi Pratama', 'Universitas Riau', 'IT & Teknologi', '2026-07-01', '2026-09-30']

  const ws = XLSX.utils.aoa_to_sheet([header, example])
  ws['!cols'] = [{ wch: 24 }, { wch: 30 }, { wch: 22 }, { wch: 16 }, { wch: 16 }]

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Template')
  XLSX.writeFile(wb, 'INTERN-PASS-Template-Import.xlsx')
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
  const [isDragging, setIsDragging] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [interns, setInterns] = useState([])
  const [loadingInterns, setLoadingInterns] = useState(true)

  const loadInterns = useCallback(async () => {
    try {
      setLoadingInterns(true)
      const list = await getAllInterns()
      setInterns(Array.isArray(list) ? list : [])
    } catch (err) {
      console.error('Gagal memuat daftar peserta:', err)
      setInterns([])
    } finally {
      setLoadingInterns(false)
    }
  }, [getAllInterns])

  useEffect(() => {
    loadInterns()
  }, [loadInterns])

  // ── File parsing (xlsx only) ─────────────────────────────────
  const handleFile = (file) => {
    if (!file) return
    const ext = file.name.split('.').pop().toLowerCase()
    if (ext !== 'xlsx') {
      setParseError('Format file harus Excel (.xlsx). File CSV tidak diterima.')
      return
    }
    setParseError('')

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result)
        const wb = XLSX.read(data, { type: 'array' })
        const sheetName = wb.SheetNames[0]
        const ws = wb.Sheets[sheetName]
        const rawRows = XLSX.utils.sheet_to_json(ws, { defval: '' })

        if (rawRows.length === 0) {
          setParseError('File kosong atau sheet pertama tidak memiliki data.')
          return
        }

        const normalized = rawRows.map(normalizeRow).filter((r) => r.name || r.institution)
        if (normalized.length === 0) {
          setParseError('Kolom "Nama" tidak ditemukan. Pastikan menggunakan template yang disediakan.')
          return
        }

        setParsedRows(normalized)
        setPhase('preview')
      } catch {
        setParseError('File tidak dapat dibaca. Pastikan file adalah Excel (.xlsx) yang valid.')
      }
    }
    reader.readAsArrayBuffer(file)
  }

  const handleInputChange = (e) => handleFile(e.target.files[0])
  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    handleFile(e.dataTransfer.files[0])
  }

  // ── Import confirm ───────────────────────────────────────────
  const handleImport = async () => {
    if (submitting) return
    try {
      setSubmitting(true)
      const result = await importInterns(parsedRows)
      setImportResult(result)
      setPhase('result')
      if (result.added > 0) {
        toast.success(`${result.added} peserta berhasil ditambahkan!`)
        await loadInterns()
      }
      if (result.skipped > 0) {
        toast.warning(`${result.skipped} baris dilewati.`)
      }
    } catch (err) {
      console.error('Gagal mengimport peserta:', err)
      toast.error(err.message || 'Terjadi kesalahan saat mengimport data.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleReset = () => {
    setPhase('idle')
    setParsedRows([])
    setParseError('')
    setImportResult(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  const handleDeleteIntern = async (id) => {
    if (!window.confirm('Hapus data peserta ini? Aksi tidak dapat dibatalkan.')) return
    try {
      await deleteIntern(id)
      toast.success('Data peserta berhasil dihapus.')
      await loadInterns()
    } catch (err) {
      console.error('Gagal menghapus peserta:', err)
      toast.error(err.message || 'Gagal menghapus data peserta.')
    }
  }

  // ── Shared card style ────────────────────────────────────────
  const cardStyle = {
    backgroundColor: 'var(--white)',
    border: '1.5px solid var(--beige)',
    borderRadius: '1rem',
    padding: '1.25rem',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text)' }}>Import Data Peserta Magang</h1>
        <p style={{ fontSize: '0.875rem', color: 'var(--muted)', marginTop: 2 }}>
          Upload file Excel (.xlsx) untuk menambahkan data peserta magang secara massal.
        </p>
      </div>

      {/* Info alur */}
      <div
        style={{
          display: 'flex', alignItems: 'flex-start', gap: '0.75rem',
          padding: '1rem',
          backgroundColor: '#eff6ff',
          border: '1.5px solid #bfdbfe',
          borderRadius: '0.75rem',
        }}
      >
        <Info size={16} style={{ color: '#3b82f6', marginTop: 2, flexShrink: 0 }} />
        <div style={{ fontSize: '0.8rem', color: '#1e40af' }}>
          <p style={{ fontWeight: 600, marginBottom: 4 }}>Alur import:</p>
          <ol style={{ paddingLeft: '1rem', lineHeight: 1.7 }}>
            <li>Unduh template Excel → isi data peserta (nama, asal sekolah, unit, periode)</li>
            <li>Upload file .xlsx di halaman ini</li>
            <li>Preview &amp; konfirmasi data</li>
            <li>Sistem mencatat data peserta — QR Code didaftarkan terpisah oleh admin</li>
          </ol>
        </div>
      </div>

      {/* Template download */}
      <div style={{ ...cardStyle, display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ flex: 1 }}>
          <p style={{ fontWeight: 600, color: 'var(--text)', fontSize: '0.875rem' }}>Template Excel</p>
          <p style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: 2 }}>
            Unduh template .xlsx, isi data peserta magang, lalu upload kembali.
          </p>
        </div>
        <button
          onClick={downloadTemplate}
          style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.625rem 1rem',
            backgroundColor: 'var(--beige)',
            border: '1.5px solid var(--teagreen)',
            borderRadius: '0.75rem', cursor: 'pointer',
            color: 'var(--text)', fontWeight: 500, fontSize: '0.875rem',
            flexShrink: 0,
          }}
          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--teagreen)' }}
          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--beige)' }}
        >
          <Download size={15} /> Unduh Template Excel
        </button>
      </div>

      {/* ── PHASE: idle — Upload area ─────────────────────────── */}
      {phase === 'idle' && (
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
          style={{
            padding: '3rem 2rem', textAlign: 'center', cursor: 'pointer',
            borderRadius: '1rem',
            border: `2px dashed ${isDragging ? 'var(--teahover)' : 'var(--beige)'}`,
            backgroundColor: isDragging ? 'var(--cornsilk)' : 'var(--white)',
            transition: 'all 0.2s',
          }}
        >
          <input ref={fileRef} type="file" accept=".xlsx" onChange={handleInputChange} style={{ display: 'none' }} />
          <Upload size={40} style={{ margin: '0 auto 0.75rem', color: isDragging ? 'var(--teahover)' : 'var(--beige)' }} />
          <p style={{ fontWeight: 600, color: 'var(--text)', fontSize: '0.95rem' }}>
            {isDragging ? 'Lepas file di sini' : 'Klik atau drag & drop file Excel'}
          </p>
          <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: 4 }}>
            Hanya format .xlsx yang diterima
          </p>
          {parseError && (
            <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: '#dc2626' }}>
              <AlertCircle size={15} />
              <p style={{ fontSize: '0.875rem' }}>{parseError}</p>
            </div>
          )}
        </div>
      )}

      {/* ── PHASE: preview ────────────────────────────────────── */}
      {phase === 'preview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <p style={{ fontWeight: 600, color: 'var(--text)', fontSize: '0.875rem' }}>
              Preview — {parsedRows.length} baris ditemukan
            </p>
            <button
              onClick={handleReset}
              disabled={submitting}
              style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.78rem', color: 'var(--muted)', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <X size={13} /> Ganti file
            </button>
          </div>

          <div style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--cornsilk)', borderBottom: '1.5px solid var(--beige)' }}>
                    {['#', 'Nama', 'Asal Sekolah / Universitas', 'Unit', 'Periode Mulai', 'Periode Selesai'].map((h) => (
                      <th key={h} style={{ padding: '0.625rem 0.875rem', textAlign: 'left', color: 'var(--muted)', fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {parsedRows.map((row, i) => {
                    const hasError = !row.name
                    return (
                      <tr
                        key={i}
                        style={{
                          borderBottom: '1px solid var(--beige)',
                          backgroundColor: hasError ? '#fef2f2' : 'transparent',
                        }}
                      >
                        <td style={{ padding: '0.5rem 0.875rem', color: 'var(--muted)' }}>{i + 1}</td>
                        <td style={{ padding: '0.5rem 0.875rem', fontWeight: 600, color: 'var(--text)' }}>
                          {row.name || <span style={{ color: '#dc2626', fontStyle: 'italic', fontWeight: 400 }}>— kosong —</span>}
                        </td>
                        <td style={{ padding: '0.5rem 0.875rem', color: 'var(--muted)' }}>{row.institution || '-'}</td>
                        <td style={{ padding: '0.5rem 0.875rem', color: 'var(--muted)' }}>{row.unit || '-'}</td>
                        <td style={{ padding: '0.5rem 0.875rem', color: 'var(--muted)', fontFamily: 'monospace', fontSize: '0.75rem' }}>{row.period_start || '-'}</td>
                        <td style={{ padding: '0.5rem 0.875rem', color: 'var(--muted)', fontFamily: 'monospace', fontSize: '0.75rem' }}>{row.period_end || '-'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button
              onClick={handleImport}
              disabled={submitting}
              style={{
                flex: 1, padding: '0.75rem',
                backgroundColor: 'var(--teagreen)',
                border: '1.5px solid var(--teahover)',
                borderRadius: '0.75rem',
                cursor: submitting ? 'not-allowed' : 'pointer',
                opacity: submitting ? 0.6 : 1,
                color: 'var(--text)', fontWeight: 700, fontSize: '0.875rem',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
              }}
              onMouseEnter={(e) => { if (!submitting) e.currentTarget.style.backgroundColor = 'var(--teahover)' }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--teagreen)' }}
            >
              <UserPlus size={17} /> {submitting ? 'Mengimport...' : `Konfirmasi Import ${parsedRows.length} Peserta`}
            </button>
            <button
              onClick={handleReset}
              disabled={submitting}
              style={{
                padding: '0.75rem 1.25rem',
                backgroundColor: 'var(--white)',
                border: '1.5px solid var(--beige)',
                borderRadius: '0.75rem', cursor: 'pointer',
                color: 'var(--muted)', fontWeight: 500, fontSize: '0.875rem',
              }}
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {/* ── PHASE: result ─────────────────────────────────────── */}
      {phase === 'result' && importResult && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
            {[
              { label: 'Berhasil Ditambahkan', value: importResult.added, color: '#166534', bg: '#dcfce7' },
              { label: 'Dilewati', value: importResult.skipped, color: '#854d0e', bg: '#fef9c3' },
              { label: 'Total Baris', value: importResult.added + importResult.skipped, color: 'var(--text)', bg: 'var(--cornsilk)' },
            ].map(({ label, value, color, bg }) => (
              <div key={label} style={{ backgroundColor: bg, border: '1.5px solid var(--beige)', borderRadius: '0.75rem', padding: '1rem', textAlign: 'center' }}>
                <p style={{ fontSize: '1.75rem', fontWeight: 700, color }}>{value}</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 2 }}>{label}</p>
              </div>
            ))}
          </div>

          {/* Error list */}
          {importResult.errors.length > 0 && (
            <div style={{ ...cardStyle }}>
              <p style={{ fontSize: '0.875rem', fontWeight: 600, color: '#854d0e', display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
                <AlertCircle size={15} /> Peringatan
              </p>
              <ul style={{ fontSize: '0.78rem', color: 'var(--muted)', lineHeight: 1.7, paddingLeft: '0.5rem' }}>
                {importResult.errors.map((e, i) => <li key={i}>• {e}</li>)}
              </ul>
            </div>
          )}

          {/* Tabel peserta berhasil diimport */}
          {importResult.importedUsers.length > 0 && (
            <div style={cardStyle}>
              <p style={{ fontWeight: 600, color: 'var(--text)', fontSize: '0.875rem', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <CheckCircle size={15} style={{ color: '#16a34a' }} /> Peserta Berhasil Ditambahkan
              </p>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: 'var(--cornsilk)', borderBottom: '1.5px solid var(--beige)' }}>
                      {['Nama', 'Asal Sekolah / Universitas', 'Unit', 'Periode', 'ID Magang'].map((h) => (
                        <th key={h} style={{ padding: '0.5rem 0.75rem', textAlign: 'left', color: 'var(--muted)', fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {importResult.importedUsers.map((u) => (
                      <tr key={u.id} style={{ borderBottom: '1px solid var(--beige)' }}>
                        <td style={{ padding: '0.5rem 0.75rem', fontWeight: 600, color: 'var(--text)' }}>{u.profile.name}</td>
                        <td style={{ padding: '0.5rem 0.75rem', color: 'var(--muted)' }}>{u.profile.institution_name || '-'}</td>
                        <td style={{ padding: '0.5rem 0.75rem', color: 'var(--muted)' }}>{u.profile.unit || '-'}</td>
                        <td style={{ padding: '0.5rem 0.75rem', color: 'var(--muted)', fontFamily: 'monospace', fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                          {u.profile.period_start && u.profile.period_end
                            ? `${u.profile.period_start} – ${u.profile.period_end}`
                            : '-'}
                        </td>
                        <td style={{ padding: '0.5rem 0.75rem', color: 'var(--muted)', fontFamily: 'monospace', fontSize: '0.75rem' }}>{u.profile.intern_id}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <button
            onClick={handleReset}
            style={{
              alignSelf: 'flex-start',
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.625rem 1.25rem',
              backgroundColor: 'var(--beige)',
              border: '1.5px solid var(--teagreen)',
              borderRadius: '0.75rem', cursor: 'pointer',
              color: 'var(--text)', fontWeight: 500, fontSize: '0.875rem',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--teagreen)' }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--beige)' }}
          >
            <Upload size={15} /> Import File Lain
          </button>
        </div>
      )}

      {/* ── Daftar peserta terdaftar ──────────────────────────── */}
      <div style={phase === 'idle' ? undefined : { marginTop: '0.5rem' }}>
        <div style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h2 style={{ fontWeight: 600, color: 'var(--text)', fontSize: '0.875rem' }}>
              Peserta Magang Terdaftar ({interns.length})
            </h2>
          </div>

          {loadingInterns ? (
            <p style={{ fontSize: '0.875rem', color: 'var(--muted)', textAlign: 'center', padding: '2rem 0' }}>
              Memuat data peserta...
            </p>
          ) : interns.length === 0 ? (
            <p style={{ fontSize: '0.875rem', color: 'var(--muted)', textAlign: 'center', padding: '2rem 0' }}>
              Belum ada peserta terdaftar.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--cornsilk)', borderBottom: '1.5px solid var(--beige)' }}>
                    {['Nama', 'Asal Sekolah / Universitas', 'Unit', 'Periode', 'ID Magang', ''].map((h, i) => (
                      <th key={i} style={{ padding: '0.625rem 0.875rem', textAlign: i === 5 ? 'right' : 'left', color: 'var(--muted)', fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {interns.map((intern) => (
                    <tr
                      key={intern.id}
                      style={{ borderBottom: '1px solid var(--beige)' }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--cornsilk)' }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent' }}
                    >
                      <td style={{ padding: '0.5rem 0.875rem', fontWeight: 600, color: 'var(--text)' }}>{intern.name}</td>
                      <td style={{ padding: '0.5rem 0.875rem', color: 'var(--muted)' }}>{intern.institution_name || intern.institution || '-'}</td>
                      <td style={{ padding: '0.5rem 0.875rem', color: 'var(--muted)' }}>{intern.unit || '-'}</td>
                      <td style={{ padding: '0.5rem 0.875rem', color: 'var(--muted)', fontFamily: 'monospace', fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                        {intern.period_start && intern.period_end
                          ? `${intern.period_start} – ${intern.period_end}`
                          : '-'}
                      </td>
                      <td style={{ padding: '0.5rem 0.875rem', color: 'var(--muted)', fontFamily: 'monospace', fontSize: '0.75rem' }}>{intern.intern_id}</td>
                      <td style={{ padding: '0.5rem 0.875rem', textAlign: 'right' }}>
                        {Boolean(intern.id) && (
                          <button
                            onClick={() => handleDeleteIntern(intern.id)}
                            title="Hapus"
                            style={{
                              padding: '0.3rem', borderRadius: '0.4rem',
                              border: 'none', backgroundColor: 'transparent',
                              cursor: 'pointer', color: 'var(--muted)',
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#fee2e2'; e.currentTarget.style.color = '#dc2626' }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = 'var(--muted)' }}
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
    </div>
  )
}