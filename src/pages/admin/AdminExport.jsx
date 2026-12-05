import { useState } from 'react'
import { Download, FileSpreadsheet, Filter, BarChart2, Eye } from 'lucide-react'
import * as XLSX from 'xlsx'
import { useAttendance } from '../../context/AttendanceContext'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import { SHIFTS, UNITS } from '../../lib/constants'

// ─────────────────────────────────────────────────────────────
// Build rekap per user dari daftar attendance yang difilter
// ─────────────────────────────────────────────────────────────
function buildRekap(data) {
  const map = {}
  data.forEach((r) => {
    if (!map[r.user_id]) {
      map[r.user_id] = {
        user_id: r.user_id,
        user_name: r.user_name,
        unit: r.unit,
        shifts: new Set(),
        clock_in_times: [],
        clock_out_times: [],
        hadir: 0, sakit: 0, izin: 0, alpha: 0,
        clock_in_photo: null,
      }
    }
    const e = map[r.user_id]
    const type = r.attendance_type || 'hadir'
    if (type === 'hadir') e.hadir++
    else if (type === 'sakit') e.sakit++
    else if (type === 'izin') e.izin++
    else e.alpha++

    if (r.shift) e.shifts.add(SHIFTS[r.shift]?.label || r.shift)
    if (r.clock_in) e.clock_in_times.push(new Date(r.clock_in).toLocaleTimeString('id-ID', { hour12: false, timeZone: 'Asia/Jakarta' }))
    if (r.clock_out) e.clock_out_times.push(new Date(r.clock_out).toLocaleTimeString('id-ID', { hour12: false, timeZone: 'Asia/Jakarta' }))
    if (r.clock_in_photo && !e.clock_in_photo) e.clock_in_photo = r.clock_in_photo
  })
  return Object.values(map).map((e) => ({
    ...e,
    shift: [...e.shifts].join(', ') || '-',
    clock_in: e.clock_in_times.length ? e.clock_in_times[0] : '-',
    clock_out: e.clock_out_times.length ? e.clock_out_times[e.clock_out_times.length - 1] : '-',
  }))
}

export default function AdminExport() {
  const { attendances, getFilteredAttendances } = useAttendance()
  const toast = useToast()

  const [filters, setFilters] = useState({ name: '', unit: '', date: '', shift: '', status: '' })
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const setF = (k, v) => setFilters((f) => ({ ...f, [k]: v }))

  // Apply date range on top of standard filters
  const baseData = getFilteredAttendances(filters)
  const data = baseData.filter((r) => {
    if (dateFrom && r.date < dateFrom) return false
    if (dateTo && r.date > dateTo) return false
    return true
  })

  const rekap = buildRekap(data)

  // ── Export ke .xlsx ──────────────────────────────────────────
  const handleExport = () => {
    if (rekap.length === 0) {
      toast.warning('Tidak ada data untuk diekspor.')
      return
    }

    const header = [
      'No', 'Nama Peserta Magang', 'Unit', 'Shift',
      'Clock-in', 'Clock-out',
      'Jumlah Hadir', 'Jumlah Sakit', 'Jumlah Izin', 'Jumlah Alpha',
      'Keterangan', 'Foto',
    ]

    const rows = rekap.map((s, i) => [
      i + 1,
      s.user_name,
      s.unit || '-',
      s.shift,
      s.clock_in,
      s.clock_out,
      s.hadir,
      s.sakit,
      s.izin,
      s.alpha,
      '',
      s.clock_in_photo ? String(s.clock_in_photo) : '-',
    ])

    // Total row
    rows.push([
      '', 'TOTAL', '', '', '', '',
      rekap.reduce((a, s) => a + s.hadir, 0),
      rekap.reduce((a, s) => a + s.sakit, 0),
      rekap.reduce((a, s) => a + s.izin, 0),
      rekap.reduce((a, s) => a + s.alpha, 0),
      '', '',
    ])

    const ws = XLSX.utils.aoa_to_sheet([header, ...rows])

    // Column widths
    ws['!cols'] = [
      { wch: 4 }, { wch: 28 }, { wch: 20 }, { wch: 20 },
      { wch: 10 }, { wch: 10 },
      { wch: 12 }, { wch: 12 }, { wch: 11 }, { wch: 11 },
      { wch: 20 }, { wch: 30 },
    ]

    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap Kehadiran')
    XLSX.writeFile(wb, `IPAS-Rekap-Kehadiran-${new Date().toISOString().slice(0, 10)}.xlsx`)
    toast.success(`${rekap.length} peserta berhasil diekspor ke Excel!`)
  }

  // Preview 5 baris pertama
  const preview = rekap.slice(0, 5)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text)' }}>Export Data Kehadiran</h1>
        <p style={{ fontSize: '0.875rem', color: 'var(--muted)', marginTop: 2 }}>
          Pilih rentang & filter, lalu export ke Excel (.xlsx)
        </p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
        {[
          { label: 'Total Record', value: attendances.length },
          { label: 'Akan Diekspor', value: data.length, accent: true },
          { label: 'Peserta', value: rekap.length },
        ].map(({ label, value, accent }) => (
          <div key={label} style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)', borderRadius: '1rem', padding: '1rem', textAlign: 'center' }}>
            <p style={{ fontSize: '1.5rem', fontWeight: 700, color: accent ? 'var(--text)' : 'var(--text)' }}>{value}</p>
            <p style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 2 }}>{label}</p>
          </div>
        ))}
      </div>

      {/* Main 2-column layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>

        {/* LEFT — Filter */}
        <div style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)', borderRadius: '1rem', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h2 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={15} style={{ color: 'var(--muted)' }} /> Filter Data
          </h2>

          <div>
            <label className="label">Nama</label>
            <input value={filters.name} onChange={(e) => setF('name', e.target.value)} placeholder="Filter nama..." className="input-field" style={{ fontSize: '0.875rem' }} />
          </div>

          <div>
            <label className="label">Unit Kerja</label>
            <select value={filters.unit} onChange={(e) => setF('unit', e.target.value)} className="input-field" style={{ fontSize: '0.875rem' }}>
              <option value="">Semua Unit</option>
              {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label className="label">Dari Tanggal</label>
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="input-field" style={{ fontSize: '0.875rem' }} />
            </div>
            <div>
              <label className="label">Sampai Tanggal</label>
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="input-field" style={{ fontSize: '0.875rem' }} />
            </div>
          </div>

          <div>
            <label className="label">Shift</label>
            <select value={filters.shift} onChange={(e) => setF('shift', e.target.value)} className="input-field" style={{ fontSize: '0.875rem' }}>
              <option value="">Semua Shift</option>
              {Object.entries(SHIFTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
          </div>

          <button
            onClick={() => { setFilters({ name: '', unit: '', date: '', shift: '', status: '' }); setDateFrom(''); setDateTo('') }}
            style={{
              alignSelf: 'flex-start', fontSize: '0.8rem', color: 'var(--muted)',
              background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', padding: 0,
            }}
          >
            Reset semua filter
          </button>
        </div>

        {/* RIGHT — Preview */}
        <div style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)', borderRadius: '1rem', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h2 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Eye size={15} style={{ color: 'var(--muted)' }} /> Preview Data
          </h2>

          {/* Rekap singkat */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
            {[
              { label: 'Hadir', value: rekap.reduce((a, s) => a + s.hadir, 0), color: '#166534', bg: '#dcfce7' },
              { label: 'Sakit', value: rekap.reduce((a, s) => a + s.sakit, 0), color: '#1e40af', bg: '#dbeafe' },
              { label: 'Izin', value: rekap.reduce((a, s) => a + s.izin, 0), color: '#854d0e', bg: '#fef9c3' },
            ].map(({ label, value, color, bg }) => (
              <div key={label} style={{ backgroundColor: bg, borderRadius: '0.75rem', padding: '0.75rem', textAlign: 'center' }}>
                <p style={{ fontSize: '1.25rem', fontWeight: 700, color }}>{value}</p>
                <p style={{ fontSize: '0.72rem', color, fontWeight: 500 }}>{label}</p>
              </div>
            ))}
          </div>

          {/* Mini table */}
          {rekap.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)', fontSize: '0.875rem' }}>
              Tidak ada data sesuai filter.
            </div>
          ) : (
            <>
              <div style={{ overflowX: 'auto', flex: 1 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead>
                    <tr style={{ backgroundColor: 'var(--cornsilk)' }}>
                      {['Nama', 'Unit', 'H', 'S', 'I', 'A'].map((h) => (
                        <th key={h} style={{ padding: '0.5rem 0.5rem', textAlign: 'left', color: 'var(--muted)', fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((s, i) => (
                      <tr key={s.user_id} style={{ borderBottom: '1px solid var(--beige)' }}>
                        <td style={{ padding: '0.5rem', color: 'var(--text)', fontWeight: 500, maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.user_name}</td>
                        <td style={{ padding: '0.5rem', color: 'var(--muted)', maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.unit || '-'}</td>
                        <td style={{ padding: '0.5rem', color: '#166534', fontWeight: 600 }}>{s.hadir}</td>
                        <td style={{ padding: '0.5rem', color: '#1e40af', fontWeight: 600 }}>{s.sakit}</td>
                        <td style={{ padding: '0.5rem', color: '#854d0e', fontWeight: 600 }}>{s.izin}</td>
                        <td style={{ padding: '0.5rem', color: '#991b1b', fontWeight: 600 }}>{s.alpha}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {rekap.length > 5 && (
                <p style={{ fontSize: '0.75rem', color: 'var(--muted)', textAlign: 'center' }}>
                  + {rekap.length - 5} data lainnya akan ikut diekspor
                </p>
              )}
            </>
          )}
        </div>
      </div>

      {/* Kolom yang diekspor */}
      <div style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)', borderRadius: '1rem', padding: '1.25rem' }}>
        <h2 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <BarChart2 size={15} style={{ color: 'var(--muted)' }} /> Kolom yang Diekspor
        </h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {['No', 'Nama Peserta Magang', 'Unit', 'Shift', 'Clock-in', 'Clock-out', 'Jumlah Hadir', 'Jumlah Sakit', 'Jumlah Izin', 'Jumlah Alpha', 'Keterangan', 'Foto'].map((col) => (
            <span
              key={col}
              style={{
                padding: '0.25rem 0.65rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 500,
                backgroundColor: 'var(--beige)', color: 'var(--text)',
              }}
            >
              {col}
            </span>
          ))}
        </div>
      </div>

      {/* Export button */}
      <button
        onClick={handleExport}
        style={{
          width: '100%', padding: '1rem',
          backgroundColor: 'var(--teagreen)',
          border: '1.5px solid var(--teahover)',
          borderRadius: '0.75rem', cursor: 'pointer',
          color: 'var(--text)', fontWeight: 700, fontSize: '1rem',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.625rem',
        }}
        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--teahover)'}
        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--teagreen)'}
      >
        <FileSpreadsheet size={20} />
        Export ke Excel (.xlsx) — {rekap.length} Peserta
      </button>

      <p style={{ fontSize: '0.75rem', color: 'var(--muted)', textAlign: 'center' }}>
        File akan tersimpan dalam format .xlsx (kompatibel dengan Microsoft Excel)
      </p>
    </div>
  )
}
