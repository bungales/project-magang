import { useState } from 'react'
import { Search, User, Building, MapPin, Pencil, Trash2, X, Save, GraduationCap, Ban } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import Badge from '../../components/ui/Badge'
import { UNITS, AREAS } from '../../lib/constants'

// ── Badge status institusi ────────────────────────────────────
function InstitutionBadge({ name, isBlacklisted }) {
  if (!name) return <span className="text-gray-400">-</span>
  return (
    <span className="flex items-center gap-1 flex-wrap">
      <span className="text-gray-700 dark:text-gray-300">{name}</span>
      {isBlacklisted && (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-xs font-medium">
          <Ban size={10} /> Blacklist
        </span>
      )}
    </span>
  )
}

// ── Modal Edit ───────────────────────────────────────────────
function EditModal({ intern, onClose, onSave }) {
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
    onSave(intern.id, {
      ...form,
      institution_name: form.institution,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fade-in">
      <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-700">
          <div>
            <h2 className="font-bold text-gray-900 dark:text-white text-sm">Edit Data Magang</h2>
            <p className="text-xs text-gray-400 mt-0.5">{intern.intern_id}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="label">Nama Lengkap</label>
            <input
              required
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              className="input-field text-sm"
            />
          </div>

          <div>
            <label className="label">Asal Sekolah / Universitas</label>
            <input
              value={form.institution}
              onChange={(e) => set('institution', e.target.value)}
              placeholder="Nama sekolah atau universitas"
              className="input-field text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Unit Kerja</label>
              <select
                value={form.unit}
                onChange={(e) => set('unit', e.target.value)}
                className="input-field text-sm"
              >
                <option value="">Pilih Unit</option>
                {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Area Kerja</label>
              <select
                value={form.area}
                onChange={(e) => set('area', e.target.value)}
                className="input-field text-sm"
              >
                <option value="">Pilih Area</option>
                {AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Mulai Magang</label>
              <input
                type="date"
                value={form.period_start}
                onChange={(e) => set('period_start', e.target.value)}
                className="input-field text-sm"
              />
            </div>
            <div>
              <label className="label">Selesai Magang</label>
              <input
                type="date"
                value={form.period_end}
                onChange={(e) => set('period_end', e.target.value)}
                className="input-field text-sm"
              />
            </div>
          </div>

          <div>
            <label className="label">PIC / Pembimbing</label>
            <input
              value={form.pic}
              onChange={(e) => set('pic', e.target.value)}
              placeholder="Nama pembimbing"
              className="input-field text-sm"
            />
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              className="flex-1 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors"
            >
              <Save size={15} /> Simpan
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 text-sm font-medium rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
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
export default function AdminInterns() {
  const { getAllInterns, deleteIntern, updateIntern, isBlacklisted } = useAuth()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [unitFilter, setUnitFilter] = useState('')
  const [page, setPage] = useState(1)
  const [editTarget, setEditTarget] = useState(null)
  const PER_PAGE = 10

  const interns = getAllInterns()

  const filtered = interns.filter((i) => {
    const q = search.toLowerCase()
    if (search &&
      !i.name.toLowerCase().includes(q) &&
      !i.intern_id.toLowerCase().includes(q) &&
      !(i.institution_name || i.institution || '').toLowerCase().includes(q)
    ) return false
    if (unitFilter && i.unit !== unitFilter) return false
    return true
  })

  const units = [...new Set(interns.map((i) => i.unit).filter(Boolean))]
  const totalPages = Math.ceil(filtered.length / PER_PAGE)
  const paged = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  const handleDelete = (intern) => {
    if (!window.confirm(`Hapus akun "${intern.name}"? Aksi tidak dapat dibatalkan.`)) return
    deleteIntern(intern.id)
    toast.success(`Akun ${intern.name} berhasil dihapus.`)
  }

  const handleSave = (userId, updatedData) => {
    updateIntern(userId, updatedData)
    setEditTarget(null)
    toast.success('Data magang berhasil diperbarui.')
  }

  return (
    <>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Data Magang</h1>
          <p className="text-sm text-gray-500 mt-0.5">{filtered.length} dari {interns.length} data</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              placeholder="Cari nama, ID, atau institusi..."
              className="input-field pl-9 text-sm"
            />
          </div>
          <select
            value={unitFilter}
            onChange={(e) => { setUnitFilter(e.target.value); setPage(1) }}
            className="input-field text-sm sm:w-48"
          >
            <option value="">Semua Unit</option>
            {units.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </div>

        {/* Table — desktop */}
        <div className="card overflow-hidden hidden md:block">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 dark:bg-gray-700/50">
                <tr className="text-xs text-gray-400 uppercase tracking-wide">
                  <th className="text-left px-4 py-3 font-medium">Nama</th>
                  <th className="text-left px-4 py-3 font-medium">ID Magang</th>
                  <th className="text-left px-4 py-3 font-medium">Asal Sekolah / Universitas</th>
                  <th className="text-left px-4 py-3 font-medium">Unit</th>
                  <th className="text-left px-4 py-3 font-medium">Area</th>
                  <th className="text-left px-4 py-3 font-medium">Periode</th>
                  <th className="text-left px-4 py-3 font-medium">QR</th>
                  <th className="px-4 py-3 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {paged.map((intern) => {
                  const institutionName = intern.institution_name || intern.institution || ''
                  const blacklisted = isBlacklisted(institutionName)
                  return (
                    <tr key={intern.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center shrink-0">
                            <User size={14} className="text-primary-600 dark:text-primary-400" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white">{intern.name}</p>
                            <p className="text-xs text-gray-400">PIC: {intern.pic || '-'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">{intern.intern_id}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <GraduationCap size={13} className={blacklisted ? 'text-red-400' : 'text-gray-400'} />
                          <InstitutionBadge name={institutionName} isBlacklisted={blacklisted} />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{intern.unit || '-'}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{intern.area || '-'}</td>
                      <td className="px-4 py-3 text-xs text-gray-500 font-mono whitespace-nowrap">
                        {intern.period_start && intern.period_end
                          ? `${intern.period_start} – ${intern.period_end}`
                          : '-'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge color={intern.qr_code ? 'green' : 'gray'}>
                          {intern.qr_code ? 'Terdaftar' : 'Belum'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setEditTarget(intern)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors"
                            title="Edit"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleDelete(intern)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                            title="Hapus"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {paged.length === 0 && (
            <div className="text-center py-12">
              <User size={40} className="mx-auto text-gray-200 dark:text-gray-600 mb-2" />
              <p className="text-sm text-gray-400">Tidak ada data</p>
            </div>
          )}
        </div>

        {/* Cards — mobile */}
        <div className="space-y-3 md:hidden">
          {paged.map((intern) => {
            const institutionName = intern.institution_name || intern.institution || ''
            const blacklisted = isBlacklisted(institutionName)
            return (
              <div key={intern.id} className="card p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-gray-900 dark:text-white">{intern.name}</p>
                  <Badge color={intern.qr_code ? 'green' : 'gray'}>{intern.qr_code ? 'QR ✓' : 'No QR'}</Badge>
                </div>
                <p className="text-xs text-gray-400 font-mono">{intern.intern_id}</p>
                {institutionName && (
                  <div className="flex items-center gap-1 text-xs">
                    <GraduationCap size={12} className={blacklisted ? 'text-red-400' : 'text-gray-400'} />
                    <span className={blacklisted ? 'text-red-600 dark:text-red-400' : 'text-gray-600 dark:text-gray-300'}>
                      {institutionName}
                    </span>
                    {blacklisted && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 text-xs font-medium">
                        <Ban size={9} /> Blacklist
                      </span>
                    )}
                  </div>
                )}
                <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                  <span className="flex items-center gap-1"><Building size={11} />{intern.unit || '-'}</span>
                  <span className="flex items-center gap-1"><MapPin size={11} />{intern.area || '-'}</span>
                </div>
                <p className="text-xs text-gray-400">
                  {intern.period_start && intern.period_end
                    ? `${intern.period_start} s/d ${intern.period_end}`
                    : '-'}
                </p>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => setEditTarget(intern)}
                    className="flex-1 py-1.5 text-xs font-medium text-primary-600 dark:text-primary-400 border border-primary-200 dark:border-primary-700 rounded-lg hover:bg-primary-50 dark:hover:bg-primary-900/20 flex items-center justify-center gap-1 transition-colors"
                  >
                    <Pencil size={13} /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(intern)}
                    className="flex-1 py-1.5 text-xs font-medium text-red-500 border border-red-200 dark:border-red-800 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center justify-center gap-1 transition-colors"
                  >
                    <Trash2 size={13} /> Hapus
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="btn-secondary text-sm px-3 py-1.5"
            >
              ← Prev
            </button>
            <span className="text-sm text-gray-500">Hal {page} / {totalPages}</span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="btn-secondary text-sm px-3 py-1.5"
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
        />
      )}
    </>
  )
}
