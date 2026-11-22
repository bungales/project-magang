import { useState } from 'react'
import { Search, User, Building, MapPin, Calendar, QrCode } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import Badge from '../../components/ui/Badge'

export default function AdminInterns() {
  const { getAllInterns } = useAuth()
  const [search, setSearch] = useState('')
  const [unitFilter, setUnitFilter] = useState('')
  const [page, setPage] = useState(1)
  const PER_PAGE = 10

  const interns = getAllInterns()
  const filtered = interns.filter((i) => {
    if (search && !i.name.toLowerCase().includes(search.toLowerCase()) && !i.intern_id.toLowerCase().includes(search.toLowerCase())) return false
    if (unitFilter && i.unit !== unitFilter) return false
    return true
  })

  const units = [...new Set(interns.map((i) => i.unit))]
  const totalPages = Math.ceil(filtered.length / PER_PAGE)
  const paged = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Data Magang</h1>
        <p className="text-sm text-gray-500 mt-0.5">{filtered.length} dari {interns.length} data</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            placeholder="Cari nama atau ID magang..."
            className="input-field pl-9 text-sm" />
        </div>
        <select value={unitFilter} onChange={(e) => { setUnitFilter(e.target.value); setPage(1) }}
          className="input-field text-sm sm:w-48">
          <option value="">Semua Unit</option>
          {units.map((u) => <option key={u} value={u}>{u}</option>)}
        </select>
      </div>

      {/* Table desktop */}
      <div className="card overflow-hidden hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr className="text-xs text-gray-400 uppercase tracking-wide">
                <th className="text-left px-4 py-3 font-medium">Nama</th>
                <th className="text-left px-4 py-3 font-medium">ID Magang</th>
                <th className="text-left px-4 py-3 font-medium">Unit</th>
                <th className="text-left px-4 py-3 font-medium">Area</th>
                <th className="text-left px-4 py-3 font-medium">Periode</th>
                <th className="text-left px-4 py-3 font-medium">QR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {paged.map((intern) => (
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
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{intern.unit}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{intern.area}</td>
                  <td className="px-4 py-3 text-xs text-gray-500 font-mono whitespace-nowrap">
                    {intern.period_start} – {intern.period_end}
                  </td>
                  <td className="px-4 py-3">
                    <Badge color={intern.qr_code ? 'green' : 'gray'}>
                      {intern.qr_code ? 'Terdaftar' : 'Belum'}
                    </Badge>
                  </td>
                </tr>
              ))}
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

      {/* Cards mobile */}
      <div className="space-y-3 md:hidden">
        {paged.map((intern) => (
          <div key={intern.id} className="card p-4 space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-gray-900 dark:text-white">{intern.name}</p>
              <Badge color={intern.qr_code ? 'green' : 'gray'}>{intern.qr_code ? 'QR ✓' : 'No QR'}</Badge>
            </div>
            <p className="text-xs text-gray-400 font-mono">{intern.intern_id}</p>
            <div className="flex flex-wrap gap-2 text-xs text-gray-500">
              <span className="flex items-center gap-1"><Building size={11} />{intern.unit}</span>
              <span className="flex items-center gap-1"><MapPin size={11} />{intern.area}</span>
            </div>
            <p className="text-xs text-gray-400">{intern.period_start} s/d {intern.period_end}</p>
          </div>
        ))}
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
