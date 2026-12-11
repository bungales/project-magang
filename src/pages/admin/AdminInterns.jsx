import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, User, Pencil, Trash2, X, Save, SlidersHorizontal, Upload, QrCode, UserPlus } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import { UNITS, AREAS } from '../../lib/constants'

// ── Modal Tambah ─────────────────────────────────────────────
function AddModal({ onClose, onSave, saving }) {
  const [form, setForm] = useState({
    name: '', institution: '', unit: '', area: '',
    period_start: '', period_end: '', pic: '',
  })
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.45)', padding: '1rem' }}>
      <div style={{ width: '100%', maxWidth: 440, backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)', borderRadius: '1rem', overflow: 'hidden', boxShadow: '0 20px 40px rgba(0,0,0,0.15)' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 1.25rem', borderBottom: '1.5px solid var(--beige)', backgroundColor: 'var(--cornsilk)' }}>
          <div>
            <p style={{ fontWeight: 700, color: 'var(--text)', fontSize: '0.875rem' }}>Tambah Peserta Magang</p>
            <p style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 2 }}>Input data manual peserta baru</p>
          </div>
          <button onClick={onClose} disabled={saving} style={{ padding: '0.375rem', borderRadius: '0.5rem', border: 'none', cursor: 'pointer', backgroundColor: 'transparent', color: 'var(--muted)' }}>
            <X size={18} />
          </button>
        </div>
        {/* Form */}
        <form
          onSubmit={(e) => { e.preventDefault(); onSave(form) }}
          style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}
        >
          <div>
            <label className="label">Nama Lengkap <span style={{ color: '#dc2626' }}>*</span></label>
            <input required value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Nama lengkap peserta" className="input-field" style={{ fontSize: '0.875rem' }} />
          </div>
          <div>
            <label className="label">Asal Sekolah / Universitas</label>
            <input value={form.institution} onChange={(e) => set('institution', e.target.value)} placeholder="Contoh: Universitas Riau" className="input-field" style={{ fontSize: '0.875rem' }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label className="label">Unit Kerja</label>
              <select value={form.unit} onChange={(e) => set('unit', e.target.value)} className="input-field" style={{ fontSize: '0.875rem' }}>
                <option value="">Pilih Unit</option>
                {UNITS.map((u) => <option key={u.code} value={u.label}>{u.code} — {u.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Area Kerja</label>
              <select value={form.area} onChange={(e) => set('area', e.target.value)} className="input-field" style={{ fontSize: '0.875rem' }}>
                <option value="">Pilih Area</option>
                {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label className="label">Mulai Magang</label>
              <input type="date" value={form.period_start} onChange={(e) => set('period_start', e.target.value)} className="input-field" style={{ fontSize: '0.875rem' }} />
            </div>
            <div>
              <label className="label">Selesai Magang</label>
              <input type="date" value={form.period_end} onChange={(e) => set('period_end', e.target.value)} className="input-field" style={{ fontSize: '0.875rem' }} />
            </div>
          </div>
          <div>
            <label className="label">PIC / Pembimbing</label>
            <input value={form.pic} onChange={(e) => set('pic', e.target.value)} placeholder="Nama pembimbing" className="input-field" style={{ fontSize: '0.875rem' }} />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', paddingTop: '0.25rem' }}>
            <button
              type="submit" disabled={saving}
              style={{ flex: 1, padding: '0.625rem', backgroundColor: 'var(--teagreen)', color: 'var(--text)', fontWeight: 600, fontSize: '0.875rem', borderRadius: '0.75rem', border: '1.5px solid var(--teahover)', cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.6 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            >
              <UserPlus size={15} /> {saving ? 'Menyimpan...' : 'Tambah'}
            </button>
            <button
              type="button" onClick={onClose} disabled={saving}
              style={{ flex: 1, padding: '0.625rem', backgroundColor: 'var(--white)', color: 'var(--text)', fontSize: '0.875rem', fontWeight: 500, borderRadius: '0.75rem', border: '1.5px solid var(--beige)', cursor: 'pointer' }}
            >
              Batal
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Modal Edit ───────────────────────────────────────────────
function EditModal({ intern, onClose, onSave, saving }) {
  const [form, setForm] = useState({
    name: intern.name || '',
    unit: intern.unit || '',
    area: intern.area || '',
    period_start: intern.period_start || '',
    period_end: intern.period_end || '',
    pic: intern.pic || '',
    institution: intern.institution_name || intern.institution || '',
  })
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const handleSubmit = (e) => {
    e.preventDefault()
    onSave(intern.id, { ...form, institution_name: form.institution })
  }

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 50,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        backgroundColor: 'rgba(0,0,0,0.45)', padding: '1rem',
      }}
    >
      <div
        style={{
          width: '100%', maxWidth: 440,
          backgroundColor: 'var(--white)',
          border: '1.5px solid var(--beige)',
          borderRadius: '1rem',
          overflow: 'hidden',
          boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '1rem 1.25rem',
            borderBottom: '1.5px solid var(--beige)',
            backgroundColor: 'var(--cornsilk)',
          }}
        >
          <div>
            <p style={{ fontWeight: 700, color: 'var(--text)', fontSize: '0.875rem' }}>Edit Data Magang</p>
            <p style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: 2 }}>{intern.intern_id}</p>
          </div>
          <button
            onClick={onClose}
            disabled={saving}
            style={{
              padding: '0.375rem', borderRadius: '0.5rem', border: 'none',
              cursor: 'pointer', backgroundColor: 'transparent', color: 'var(--muted)',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label className="label">Nama Lengkap</label>
            <input required value={form.name} onChange={(e) => set('name', e.target.value)} className="input-field" style={{ fontSize: '0.875rem' }} />
          </div>
          <div>
            <label className="label">Asal Sekolah / Universitas</label>
            <input value={form.institution} onChange={(e) => set('institution', e.target.value)} placeholder="Nama sekolah atau universitas" className="input-field" style={{ fontSize: '0.875rem' }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label className="label">Unit Kerja</label>
              <select value={form.unit} onChange={(e) => set('unit', e.target.value)} className="input-field" style={{ fontSize: '0.875rem' }}>
                <option value="">Pilih Unit</option>
                {UNITS.map((u) => <option key={u.code} value={u.label}>{u.code} — {u.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Area Kerja</label>
              <select value={form.area} onChange={(e) => set('area', e.target.value)} className="input-field" style={{ fontSize: '0.875rem' }}>
                <option value="">Pilih Area</option>
                {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label className="label">Mulai Magang</label>
              <input type="date" value={form.period_start} onChange={(e) => set('period_start', e.target.value)} className="input-field" style={{ fontSize: '0.875rem' }} />
            </div>
            <div>
              <label className="label">Selesai Magang</label>
              <input type="date" value={form.period_end} onChange={(e) => set('period_end', e.target.value)} className="input-field" style={{ fontSize: '0.875rem' }} />
            </div>
          </div>
          <div>
            <label className="label">PIC / Pembimbing</label>
            <input value={form.pic} onChange={(e) => set('pic', e.target.value)} placeholder="Nama pembimbing" className="input-field" style={{ fontSize: '0.875rem' }} />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', paddingTop: '0.25rem' }}>
            <button
              type="submit"
              disabled={saving}
              style={{
                flex: 1, padding: '0.625rem', backgroundColor: 'var(--teagreen)',
                color: 'var(--text)', fontWeight: 600, fontSize: '0.875rem',
                borderRadius: '0.75rem', border: '1.5px solid var(--teahover)',
                cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.6 : 1,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
              }}
            >
              <Save size={15} /> {saving ? 'Menyimpan...' : 'Simpan'}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              style={{
                flex: 1, padding: '0.625rem',
                backgroundColor: 'var(--white)', color: 'var(--text)',
                fontSize: '0.875rem', fontWeight: 500,
                borderRadius: '0.75rem', border: '1.5px solid var(--beige)',
                cursor: 'pointer',
              }}
            >
              Batal
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Halaman utama ────────────────────────────────────────────
const PER_PAGE = 10

export default function AdminInterns() {
  const { getAllInterns, deleteIntern, updateIntern, importInterns } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [interns, setInterns] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [search, setSearch] = useState('')
  const [showFilter, setShowFilter] = useState(false)
  const [unitFilter, setUnitFilter] = useState('')
  const [page, setPage] = useState(1)
  const [editTarget, setEditTarget] = useState(null)

  const fetchInterns = async () => {
    try {
      setLoading(true)
      const data = await getAllInterns()
      setInterns(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Gagal mengambil data peserta:', error)
      toast.error('Gagal memuat data peserta magang.')
      setInterns([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchInterns()
  }, [])

  const filtered = interns.filter((i) => {
    const q = search.toLowerCase()
    const matchSearch =
      !search ||
      i.name?.toLowerCase().includes(q) ||
      i.intern_id?.toLowerCase().includes(q) ||
      (i.institution_name || i.institution || '').toLowerCase().includes(q)
    const matchUnit = !unitFilter || i.unit === unitFilter
    return matchSearch && matchUnit
  })

  const totalPages = Math.ceil(filtered.length / PER_PAGE)
  const paged = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  const units = [...new Set(interns.map((i) => i.unit).filter(Boolean))]

  const handleDelete = async (intern) => {
    if (!window.confirm(`Hapus akun "${intern.name}"? Aksi tidak dapat dibatalkan.`)) return
    try {
      await deleteIntern(intern.id)
      toast.success(`Akun ${intern.name} berhasil dihapus.`)
      await fetchInterns()
    } catch (error) {
      console.error('Gagal menghapus peserta:', error)
      toast.error(error.message || 'Gagal menghapus data peserta.')
    }
  }

  const handleSave = async (userId, updatedData) => {
    try {
      setSaving(true)
      await updateIntern(userId, updatedData)
      setEditTarget(null)
      toast.success('Data magang berhasil diperbarui.')
      await fetchInterns()
    } catch (error) {
      console.error('Gagal memperbarui peserta:', error)
      toast.error(error.message || 'Gagal memperbarui data magang.')
    } finally {
      setSaving(false)
    }
  }

  const handleAdd = async (formData) => {
    try {
      setSaving(true)
      const result = await importInterns([{
        name: formData.name,
        institution: formData.institution,
        institution_name: formData.institution,
        unit: formData.unit,
        area: formData.area,
        period_start: formData.period_start,
        period_end: formData.period_end,
        pic: formData.pic,
      }])
      setShowAdd(false)
      toast.success(`Peserta "${formData.name}" berhasil ditambahkan.`)
      await fetchInterns()
    } catch (error) {
      console.error('Gagal menambah peserta:', error)
      toast.error(error.message || 'Gagal menambahkan peserta.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {/* Header */}
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text)' }}>Data Peserta Magang</h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--muted)', marginTop: 2 }}>
            {filtered.length} dari {interns.length} data
          </p>
        </div>

        {/* Search + action bar */}
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={15} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              placeholder="Cari nama, ID, atau institusi..."
              className="input-field"
              style={{ paddingLeft: '2.25rem', fontSize: '0.875rem' }}
            />
          </div>

          {/* Filter button */}
          <button
            onClick={() => setShowFilter((v) => !v)}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.625rem 1rem',
              backgroundColor: showFilter ? 'var(--teagreen)' : 'var(--white)',
              border: '1.5px solid var(--teagreen)',
              borderRadius: '0.75rem', cursor: 'pointer',
              color: 'var(--text)', fontWeight: 500, fontSize: '0.875rem',
            }}
          >
            <SlidersHorizontal size={15} /> Filter
          </button>

          {/* Tombol Tambah */}
          <button
            onClick={() => setShowAdd(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.625rem 1rem',
              backgroundColor: 'var(--white)',
              border: '1.5px solid var(--teagreen)',
              borderRadius: '0.75rem', cursor: 'pointer',
              color: 'var(--text)', fontWeight: 600, fontSize: '0.875rem',
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--cornsilk)'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--white)'}
          >
            <UserPlus size={15} /> Tambah
          </button>

          {/* Import Data button */}
          <button
            onClick={() => navigate('/admin/import')}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.5rem',
              padding: '0.625rem 1rem',
              backgroundColor: 'var(--teagreen)',
              border: '1.5px solid var(--teahover)',
              borderRadius: '0.75rem', cursor: 'pointer',
              color: 'var(--text)', fontWeight: 600, fontSize: '0.875rem',
            }}
          >
            <Upload size={15} /> Import Data
          </button>
        </div>

        {/* Filter panel */}
        {showFilter && (
          <div
            style={{
              backgroundColor: 'var(--cornsilk)',
              border: '1.5px solid var(--beige)',
              borderRadius: '0.75rem',
              padding: '1rem',
              display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'flex-end',
            }}
          >
            <div style={{ flex: 1, minWidth: 160 }}>
              <label className="label" style={{ fontSize: '0.8rem' }}>Unit Kerja</label>
              <select
                value={unitFilter}
                onChange={(e) => { setUnitFilter(e.target.value); setPage(1) }}
                className="input-field"
                style={{ fontSize: '0.875rem' }}
              >
                <option value="">Semua Unit</option>
                {UNITS.map((u) => <option key={u.code} value={u.label}>{u.code} — {u.label}</option>)}
              </select>
            </div>
            <button
              onClick={() => { setUnitFilter(''); setSearch(''); setPage(1) }}
              style={{
                padding: '0.625rem 1rem', fontSize: '0.8rem',
                backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)',
                borderRadius: '0.75rem', cursor: 'pointer', color: 'var(--muted)',
              }}
            >
              Reset
            </button>
          </div>
        )}

        {/* Table */}
        <div
          style={{
            backgroundColor: 'var(--white)',
            border: '1.5px solid var(--beige)',
            borderRadius: '1rem',
            overflow: 'hidden',
          }}
        >
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--cornsilk)', borderBottom: '1.5px solid var(--beige)' }}>
                  {['No', 'Nama', 'Asal Sekolah / Universitas', 'Unit', 'Periode Magang', 'Foto Wajah', 'QR Code', 'Aksi'].map((h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: h === 'Aksi' ? 'right' : 'left',
                        padding: '0.75rem 1rem',
                        fontWeight: 600, fontSize: '0.75rem',
                        color: 'var(--muted)',
                        textTransform: 'uppercase', letterSpacing: '0.05em',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '2.5rem 1rem', fontSize: '0.875rem', color: 'var(--muted)' }}>
                      Memuat data peserta magang...
                    </td>
                  </tr>
                ) : (
                  paged.map((intern, idx) => {
                    const institutionName = intern.institution_name || intern.institution || '-'
                    const rowNum = (page - 1) * PER_PAGE + idx + 1
                    return (
                      <tr
                        key={intern.id}
                        style={{ borderBottom: '1px solid var(--beige)' }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--cornsilk)')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                      >
                        {/* No */}
                        <td style={{ padding: '0.75rem 1rem', color: 'var(--muted)', fontSize: '0.8rem' }}>{rowNum}</td>

                        {/* Nama */}
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <p style={{ fontWeight: 600, color: 'var(--text)' }}>{intern.name}</p>
                          <p style={{ fontSize: '0.72rem', color: 'var(--muted)', fontFamily: 'monospace' }}>{intern.intern_id}</p>
                        </td>

                        {/* Asal Sekolah */}
                        <td style={{ padding: '0.75rem 1rem', color: 'var(--text)', maxWidth: 200 }}>
                          <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {institutionName}
                          </span>
                        </td>

                        {/* Unit */}
                        <td style={{ padding: '0.75rem 1rem', color: 'var(--muted)', whiteSpace: 'nowrap' }}>{intern.unit || '-'}</td>

                        {/* Periode */}
                        <td style={{ padding: '0.75rem 1rem', color: 'var(--muted)', fontFamily: 'monospace', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                          {intern.period_start && intern.period_end
                            ? `${intern.period_start} – ${intern.period_end}`
                            : '-'}
                        </td>

                        {/* Foto Wajah */}
                        <td style={{ padding: '0.75rem 1rem' }}>
                          {intern.avatar ? (
                            <img
                              src={intern.avatar}
                              alt={intern.name}
                              style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', border: '1.5px solid var(--beige)' }}
                            />
                          ) : (
                            <div
                              style={{
                                width: 40, height: 40, borderRadius: '50%',
                                backgroundColor: 'var(--beige)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                border: '1.5px solid var(--teagreen)',
                              }}
                            >
                              <User size={18} style={{ color: 'var(--muted)' }} />
                            </div>
                          )}
                        </td>

                        {/* QR Code */}
                        <td style={{ padding: '0.75rem 1rem' }}>
                          <button
                            onClick={() => navigate('/admin/qr-register')}
                            style={{
                              display: 'inline-flex', alignItems: 'center', gap: '0.3rem',
                              padding: '0.25rem 0.65rem', borderRadius: '999px',
                              fontSize: '0.75rem', fontWeight: 600,
                              cursor: 'pointer', border: 'none',
                              backgroundColor: intern.qr_code ? '#dcfce7' : 'var(--beige)',
                              color: intern.qr_code ? '#166534' : 'var(--muted)',
                            }}
                            title={intern.qr_code ? 'QR terdaftar — klik untuk kelola' : 'Belum ada QR — klik untuk daftarkan'}
                          >
                            <QrCode size={11} />
                            {intern.qr_code ? 'Terdaftar' : 'Belum'}
                          </button>
                        </td>

                        {/* Aksi */}
                        <td style={{ padding: '0.75rem 1rem', textAlign: 'right' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.25rem' }}>
                            <button
                              onClick={() => setEditTarget(intern)}
                              title="Edit"
                              style={{
                                padding: '0.375rem', borderRadius: '0.5rem', border: 'none',
                                backgroundColor: 'transparent', cursor: 'pointer', color: 'var(--muted)',
                              }}
                              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--beige)'; e.currentTarget.style.color = 'var(--text)' }}
                              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = 'var(--muted)' }}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              onClick={() => handleDelete(intern)}
                              title="Hapus"
                              style={{
                                padding: '0.375rem', borderRadius: '0.5rem', border: 'none',
                                backgroundColor: 'transparent', cursor: 'pointer', color: 'var(--muted)',
                              }}
                              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#fee2e2'; e.currentTarget.style.color = '#dc2626' }}
                              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = 'var(--muted)' }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {!loading && paged.length === 0 && (
            <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
              <User size={40} style={{ margin: '0 auto 0.5rem', color: 'var(--beige)' }} />
              <p style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>Tidak ada data yang sesuai.</p>
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="btn-secondary"
              style={{ fontSize: '0.875rem', padding: '0.375rem 0.75rem' }}
            >
              ← Prev
            </button>
            <span style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>Hal {page} / {totalPages}</span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="btn-secondary"
              style={{ fontSize: '0.875rem', padding: '0.375rem 0.75rem' }}
            >
              Next →
            </button>
          </div>
        )}
      </div>

      {/* Modal Edit */}
      {editTarget && (
        <EditModal
          intern={editTarget}
          onClose={() => setEditTarget(null)}
          onSave={handleSave}
          saving={saving}
        />
      )}

      {/* Modal Tambah */}
      {showAdd && (
        <AddModal
          onClose={() => setShowAdd(false)}
          onSave={handleAdd}
          saving={saving}
        />
      )}
    </>
  )
}