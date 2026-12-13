import { useState, useEffect } from 'react'
import { FileSpreadsheet, Filter, BarChart2, Eye, Camera, X, Image as ImageIcon } from 'lucide-react'
import * as XLSX from 'xlsx'
import { useAttendance } from '../../context/AttendanceContext'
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
        hadir: 0,
        sakit: 0,
        izin: 0,
        alpha: 0,
        notes: [],
        clock_in_photo: null,
      }
    }
    const e = map[r.user_id]
    const type = r.attendance_type || 'hadir'
    if (type === 'hadir') e.hadir++
    else if (type === 'sakit') e.sakit++
    else if (type === 'izin') e.izin++
    else e.alpha++

    if (r.shift) e.shifts.add(SHIFTS[r.shift]?.label || r.shift_label || r.shift)
    if (r.clock_in) {
      e.clock_in_times.push(
        new Date(r.clock_in).toLocaleTimeString('id-ID', { hour12: false, timeZone: 'Asia/Jakarta' })
      )
    }
    if (r.clock_out) {
      e.clock_out_times.push(
        new Date(r.clock_out).toLocaleTimeString('id-ID', { hour12: false, timeZone: 'Asia/Jakarta' })
      )
    }

    if (r.late_reason) {
      e.notes.push(`Terlambat: ${r.late_reason}${r.late_reason_detail ? ` (${r.late_reason_detail})` : ''}`)
    }
    if (r.early_leave_reason) {
      e.notes.push(`Pulang Cepat: ${r.early_leave_reason}${r.early_leave_detail ? ` (${r.early_leave_detail})` : ''}`)
    }
    if (!r.late_reason && !r.early_leave_reason && r.keterangan) {
      e.notes.push(r.keterangan)
    }

    if (r.clock_in_photo && !e.clock_in_photo) e.clock_in_photo = r.clock_in_photo
  })

  return Object.values(map).map((e) => ({
    ...e,
    shift: [...e.shifts].join(', ') || '-',
    clock_in: e.clock_in_times.length ? e.clock_in_times[0] : '-',
    clock_out: e.clock_out_times.length ? e.clock_out_times[e.clock_out_times.length - 1] : '-',
    keterangan: [...new Set(e.notes)].join('; ') || '-',
  }))
}

export default function AdminExport() {
  const { attendances, getFilteredAttendances } = useAttendance()
  const toast = useToast()

  const [filters, setFilters] = useState({ name: '', unit: '', date: '', shift: '', status: '' })
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [baseData, setBaseData] = useState([])
  const [loading, setLoading] = useState(true)
  const [zoomPhoto, setZoomPhoto] = useState(null)

  const setF = (k, v) => setFilters((f) => ({ ...f, [k]: v }))

  useEffect(() => {
    let active = true

    const loadFiltered = async () => {
      try {
        setLoading(true)
        const res = await getFilteredAttendances(filters)
        if (active) {
          setBaseData(Array.isArray(res) ? res : [])
        }
      } catch (err) {
        console.error('Gagal memuat data export:', err)
        if (active) setBaseData([])
      } finally {
        if (active) setLoading(false)
      }
    }

    loadFiltered()

    return () => {
      active = false
    }
  }, [filters, getFilteredAttendances])

  // Apply date range on top of standard filters
  const data = baseData.filter((r) => {
    if (dateFrom && r.date < dateFrom) return false
    if (dateTo && r.date > dateTo) return false
    return true
  })

  const rekap = buildRekap(data)
  const totalRecords = Array.isArray(attendances) ? attendances.length : baseData.length

  const exportColumns = [
    'No',
    'Nama Peserta Magang',
    'Unit',
    'Shift',
    'Clock-in',
    'Clock-out',
    'Jumlah Hadir',
    'Jumlah Sakit',
    'Jumlah Izin',
    'Jumlah Alpha',
    'Keterangan',
    'Foto',
  ]

  // ── Export ke .xlsx ──────────────────────────────────────────
  const handleExport = () => {
    if (rekap.length === 0) {
      toast.warning('Tidak ada data untuk diekspor.')
      return
    }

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
      s.keterangan,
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

    const ws = XLSX.utils.aoa_to_sheet([exportColumns, ...rows])

    // Column widths
    ws['!cols'] = [
      { wch: 4 }, { wch: 28 }, { wch: 20 }, { wch: 20 },
      { wch: 12 }, { wch: 12 },
      { wch: 12 }, { wch: 12 }, { wch: 11 }, { wch: 11 },
      { wch: 28 }, { wch: 36 },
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
          Pilih rentang &amp; filter, lalu export ke Excel (.xlsx)
        </p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
        {[
          { label: 'Total Record', value: totalRecords },
          { label: 'Akan Diekspor', value: data.length, accent: true },
          { label: 'Peserta', value: rekap.length },
        ].map(({ label, value }) => (
          <div key={label} style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)', borderRadius: '1rem', padding: '1rem', textAlign: 'center' }}>
            <p style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text)' }}>{value}</p>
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
              {UNITS.map((u) => <option key={u.code} value={u.label}>{u.code} — {u.label}</option>)}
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
          {loading ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--muted)', fontSize: '0.875rem' }}>
              Memuat preview data...
            </div>
          ) : rekap.length === 0 ? (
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
                    {preview.map((s) => (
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

      {/* Kolom yang diekspor + Preview Foto Bukti Absensi */}
      <div style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)', borderRadius: '1rem', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BarChart2 size={15} style={{ color: 'var(--muted)' }} /> Kolom yang Diekspor
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {exportColumns.map((col) => (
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

        {/* Preview Foto Bukti Absensi per Peserta */}
        {rekap.length > 0 && (
          <div style={{ borderTop: '1px solid var(--beige)', paddingTop: '1rem' }}>
            <p style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Camera size={14} /> Preview Foto Bukti Absensi ({rekap.length} Peserta)
            </p>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--cornsilk)', textAlign: 'left' }}>
                    <th style={{ padding: '0.5rem 0.75rem', color: 'var(--muted)', fontWeight: 600 }}>Nama Peserta</th>
                    <th style={{ padding: '0.5rem 0.75rem', color: 'var(--muted)', fontWeight: 600 }}>Clock-in</th>
                    <th style={{ padding: '0.5rem 0.75rem', color: 'var(--muted)', fontWeight: 600 }}>Clock-out</th>
                    <th style={{ padding: '0.5rem 0.75rem', color: 'var(--muted)', fontWeight: 600 }}>Foto</th>
                    <th style={{ padding: '0.5rem 0.75rem', color: 'var(--muted)', fontWeight: 600 }}>Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {rekap.map((s) => (
                    <tr key={s.user_id} style={{ borderBottom: '1px solid var(--beige)' }}>
                      <td style={{ padding: '0.6rem 0.75rem', fontWeight: 600, color: 'var(--text)' }}>
                        {s.user_name}
                        <div style={{ fontSize: '0.7rem', fontWeight: 400, color: 'var(--muted)' }}>{s.unit || '-'}</div>
                      </td>
                      <td style={{ padding: '0.6rem 0.75rem', fontFamily: 'monospace', fontSize: '0.75rem', color: 'var(--text)' }}>
                        {s.clock_in}
                      </td>
                      <td style={{ padding: '0.6rem 0.75rem', fontFamily: 'monospace', fontSize: '0.75rem', color: 'var(--text)' }}>
                        {s.clock_out}
                      </td>
                      <td style={{ padding: '0.6rem 0.75rem' }}>
                        {s.clock_in_photo ? (
                          <button
                            type="button"
                            onClick={() =>
                              setZoomPhoto({
                                url: s.clock_in_photo,
                                title: `Foto Bukti Absensi — ${s.user_name} (${s.clock_in})`,
                              })
                            }
                            style={{
                              display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                              padding: '0.25rem', borderRadius: '0.5rem',
                              border: '1px solid var(--beige)', backgroundColor: 'var(--cornsilk)',
                              cursor: 'pointer',
                            }}
                          >
                            <img
                              src={s.clock_in_photo}
                              alt={`Foto ${s.user_name}`}
                              style={{ width: 44, height: 34, objectFit: 'cover', borderRadius: '0.35rem' }}
                            />
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.72rem', color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                            <ImageIcon size={13} /> Belum ada
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '0.6rem 0.75rem', fontSize: '0.75rem', color: 'var(--muted)', maxWidth: 220 }}>
                        {s.keterangan}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Export button */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.4rem' }}>
        <button
          onClick={handleExport}
          style={{
            padding: '0.65rem 1.25rem',
            backgroundColor: 'var(--teagreen)',
            border: '1.5px solid var(--teahover)',
            borderRadius: '0.75rem', cursor: 'pointer',
            color: 'var(--text)', fontWeight: 700, fontSize: '0.875rem',
            display: 'flex', alignItems: 'center', gap: '0.5rem',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--teahover)')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--teagreen)')}
        >
          <FileSpreadsheet size={16} />
          Export ke Excel (.xlsx) — {rekap.length} Peserta
        </button>
        <p style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
          File akan tersimpan dalam format .xlsx (kompatibel dengan Microsoft Excel)
        </p>
      </div>

      {/* Modal Zoom Foto */}
      {zoomPhoto && (
        <div
          onClick={() => setZoomPhoto(null)}
          style={{
            position: 'fixed', inset: 0, zIndex: 50,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            backgroundColor: 'rgba(0,0,0,0.75)', padding: '1rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%', maxWidth: 440, borderRadius: '1rem',
              backgroundColor: 'var(--white)', padding: '1rem',
              boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <p style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text)' }}>{zoomPhoto.title}</p>
              <button
                type="button"
                onClick={() => setZoomPhoto(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}
              >
                <X size={18} />
              </button>
            </div>
            <img
              src={zoomPhoto.url}
              alt={zoomPhoto.title}
              style={{ width: '100%', maxHeight: '70vh', objectFit: 'contain', borderRadius: '0.75rem', backgroundColor: '#111827' }}
            />
          </div>
        </div>
      )}
    </div>
  )
}