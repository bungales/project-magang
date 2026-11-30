import { useState } from 'react'
import {
  ShieldCheck, CheckCircle, XCircle, Search,
  AlertTriangle, Ban, FileText,
} from 'lucide-react'
import { useAttendance } from '../../context/AttendanceContext'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import Badge from '../../components/ui/Badge'
import { SHIFTS } from '../../lib/constants'

// ── Batas toleransi penolakan sebelum blacklist ───────────────
const REJECTION_THRESHOLD = 3

// ── Panel catatan penolakan (muncul inline per kartu) ─────────
function RejectionPanel({ record, onConfirm, onCancel, rejectionCount }) {
  const [notes, setNotes] = useState('')
  const [touched, setTouched] = useState(false)
  const isNearLimit = rejectionCount >= REJECTION_THRESHOLD
  const willTriggerBlacklist = rejectionCount > REJECTION_THRESHOLD

  const handleSubmit = () => {
    setTouched(true)
    if (!notes.trim()) return
    onConfirm(notes)
  }

  return (
    <div className="mt-3 space-y-3 border-t border-gray-100 dark:border-gray-700 pt-3">
      {/* Peringatan mendekati batas */}
      {isNearLimit && !willTriggerBlacklist && (
        <div className="flex items-start gap-2 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-700">
          <AlertTriangle size={15} className="text-amber-500 mt-0.5 shrink-0" />
          <p className="text-xs text-amber-700 dark:text-amber-300">
            <span className="font-semibold">Peringatan:</span> Intern ini sudah ditolak {rejectionCount} kali.
            Penolakan berikutnya akan memicu <span className="font-semibold">blacklist otomatis</span> untuk institusi asalnya.
          </p>
        </div>
      )}

      {/* Peringatan akan memicu blacklist */}
      {willTriggerBlacklist && (
        <div className="flex items-start gap-2 p-3 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-200 dark:border-red-700">
          <Ban size={15} className="text-red-500 mt-0.5 shrink-0" />
          <p className="text-xs text-red-700 dark:text-red-300">
            <span className="font-semibold">Blacklist akan aktif:</span> Penolakan ini ({rejectionCount + 1}x) melampaui batas toleransi.
            Institusi <span className="font-semibold">{record.institution_name || '-'}</span> akan diblacklist otomatis.
          </p>
        </div>
      )}

      {/* Input catatan */}
      <div>
        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
          Catatan Penolakan <span className="text-red-500">*</span>
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onBlur={() => setTouched(true)}
          placeholder="Tuliskan alasan penolakan absensi ini secara jelas..."
          rows={3}
          className={`w-full px-3 py-2.5 text-sm rounded-xl border resize-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 transition-all ${
            touched && !notes.trim()
              ? 'border-red-400 focus:ring-red-400/40'
              : 'border-gray-200 dark:border-gray-600 focus:ring-primary-400/40'
          }`}
        />
        {touched && !notes.trim() && (
          <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
            <FileText size={12} /> Catatan tidak boleh kosong.
          </p>
        )}
      </div>

      <div className="flex gap-2">
        <button
          onClick={handleSubmit}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold rounded-xl transition-colors"
        >
          <XCircle size={15} /> Simpan Penolakan
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-2 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 text-sm rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          Batal
        </button>
      </div>
    </div>
  )
}

// ── Halaman utama ─────────────────────────────────────────────
export default function AdminVerification() {
  const { attendances, verifyAttendance, countRejections } = useAttendance()
  const { profile: adminProfile, triggerBlacklist } = useAuth()
  const toast = useToast()

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('pending')
  // ID record yang sedang dalam mode "input catatan penolakan"
  const [rejectingId, setRejectingId] = useState(null)
  // Banner blacklist
  const [blacklistAlert, setBlacklistAlert] = useState(null)

  const data = attendances
    .filter((a) => {
      if (filter !== 'all' && a.verification_status !== filter) return false
      if (search && !a.user_name.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))

  const pendingCount = attendances.filter((a) => a.verification_status === 'pending').length

  // ── Setujui ───────────────────────────────────────────────
  const handleApprove = (record) => {
    const result = verifyAttendance(record.id, 'approved', '', adminProfile?.name || 'Admin', null)
    if (result.success) toast.success(`Absensi ${record.user_name} disetujui (ACC).`)
  }

  // ── Konfirmasi penolakan setelah catatan diisi ────────────
  const handleRejectConfirm = (record, notes) => {
    const result = verifyAttendance(
      record.id,
      'rejected',
      notes,
      adminProfile?.name || 'Admin',
      triggerBlacklist
    )

    if (!result.success) {
      toast.error(result.error)
      return
    }

    setRejectingId(null)
    toast.error(`Absensi ${record.user_name} ditolak.`)

    // Tampilkan banner blacklist jika terpicu
    if (result.blacklistTriggered) {
      setBlacklistAlert(result.blacklistInstitution)
      setTimeout(() => setBlacklistAlert(null), 10000)
    }
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Verifikasi Absensi</h1>
          <p className="text-sm text-gray-500 mt-0.5">{pendingCount} menunggu verifikasi</p>
        </div>
        {pendingCount > 0 && (
          <span className="bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-full">
            {pendingCount}
          </span>
        )}
      </div>

      {/* Banner blacklist aktif */}
      {blacklistAlert && (
        <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-300 dark:border-red-700 animate-fade-in">
          <Ban size={18} className="text-red-500 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-bold text-red-700 dark:text-red-300">Blacklist Otomatis Aktif</p>
            <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">
              Institusi <span className="font-semibold">"{blacklistAlert}"</span> telah diblacklist.
              Registrasi baru dari institusi ini tidak lagi diizinkan.
            </p>
          </div>
          <button
            onClick={() => setBlacklistAlert(null)}
            className="ml-auto text-red-400 hover:text-red-600 text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1">
        {[
          { key: 'pending', label: 'Pending' },
          { key: 'approved', label: 'Disetujui' },
          { key: 'rejected', label: 'Ditolak' },
          { key: 'all', label: 'Semua' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => { setFilter(key); setRejectingId(null) }}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
              filter === key
                ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama intern..."
          className="input-field pl-9 text-sm"
        />
      </div>

      {/* List */}
      {data.length === 0 ? (
        <div className="text-center py-12 card p-8">
          <ShieldCheck size={48} className="mx-auto text-gray-200 dark:text-gray-600 mb-3" />
          <p className="text-gray-400 text-sm">Tidak ada data untuk diverifikasi</p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.map((record) => {
            const rejectionCount = countRejections(record.user_id)
            const isRejecting = rejectingId === record.id

            return (
              <div key={record.id} className="card p-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{record.user_name}</p>
                    <p className="text-xs text-gray-400">
                      {record.unit} · {record.date}
                      {record.institution_name && (
                        <> · <span className="text-gray-500">{record.institution_name}</span></>
                      )}
                    </p>
                  </div>
                  <Badge
                    color={
                      record.verification_status === 'approved'
                        ? 'green'
                        : record.verification_status === 'rejected'
                        ? 'red'
                        : 'gray'
                    }
                  >
                    {record.verification_status === 'approved'
                      ? 'Disetujui'
                      : record.verification_status === 'rejected'
                      ? 'Ditolak'
                      : 'Pending'}
                  </Badge>
                </div>

                {/* Detail absensi */}
                <div className="grid grid-cols-3 gap-3 text-sm mb-3">
                  <div>
                    <p className="text-xs text-gray-400">Shift</p>
                    <p className="font-medium text-gray-700 dark:text-gray-300 text-xs">
                      {SHIFTS[record.shift]?.label || record.shift}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Clock In</p>
                    <p className="font-mono text-xs text-gray-700 dark:text-gray-300">
                      {record.clock_in
                        ? new Date(record.clock_in).toLocaleTimeString('id-ID', {
                            hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta',
                          })
                        : '-'}
                    </p>
                    <Badge color={record.clock_in_status === 'late' ? 'yellow' : 'green'}>
                      {record.clock_in_status === 'late' ? 'Terlambat' : 'Tepat Waktu'}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Clock Out</p>
                    <p className="font-mono text-xs text-gray-700 dark:text-gray-300">
                      {record.clock_out
                        ? new Date(record.clock_out).toLocaleTimeString('id-ID', {
                            hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta',
                          })
                        : '-'}
                    </p>
                  </div>
                </div>

                {/* Alasan terlambat / pulang cepat */}
                {(record.late_reason || record.early_leave_reason) && (
                  <div className="p-2.5 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg mb-3">
                    {record.late_reason && (
                      <p className="text-xs text-yellow-700 dark:text-yellow-300">
                        <span className="font-semibold">Alasan Terlambat:</span> {record.late_reason}
                        {record.late_reason_detail && ` — ${record.late_reason_detail}`}
                      </p>
                    )}
                    {record.early_leave_reason && (
                      <p className="text-xs text-orange-600 dark:text-orange-400">
                        <span className="font-semibold">Alasan Pulang Cepat:</span> {record.early_leave_reason}
                        {record.early_leave_detail && ` — ${record.early_leave_detail}`}
                      </p>
                    )}
                  </div>
                )}

                {/* Catatan penolakan yang sudah tersimpan */}
                {record.verification_status === 'rejected' && record.rejection_notes && (
                  <div className="p-2.5 bg-red-50 dark:bg-red-900/10 rounded-lg mb-3 border border-red-100 dark:border-red-800">
                    <p className="text-xs text-red-600 dark:text-red-400">
                      <span className="font-semibold">Catatan Penolakan:</span> {record.rejection_notes}
                    </p>
                    {record.verified_by && (
                      <p className="text-xs text-gray-400 mt-1">
                        Oleh: {record.verified_by} · {record.verified_at
                          ? new Date(record.verified_at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })
                          : ''}
                      </p>
                    )}
                  </div>
                )}

                {/* Indikator penolakan sebelumnya */}
                {rejectionCount > 0 && record.verification_status !== 'rejected' && (
                  <div className="flex items-center gap-1.5 mb-3">
                    <AlertTriangle size={12} className="text-amber-500" />
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      Riwayat penolakan: <span className="font-semibold">{rejectionCount}x</span>
                      {rejectionCount >= REJECTION_THRESHOLD && (
                        <span className="text-red-500 font-semibold"> — mendekati batas blacklist</span>
                      )}
                    </p>
                  </div>
                )}

                {/* Tombol aksi (hanya untuk status pending) */}
                {record.verification_status === 'pending' && !isRejecting && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleApprove(record)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-green-500 hover:bg-green-600 text-white text-sm font-medium rounded-lg transition-colors"
                    >
                      <CheckCircle size={15} /> Setujui (ACC)
                    </button>
                    <button
                      onClick={() => setRejectingId(record.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-colors"
                    >
                      <XCircle size={15} /> Tolak
                    </button>
                  </div>
                )}

                {/* Panel input catatan penolakan */}
                {record.verification_status === 'pending' && isRejecting && (
                  <RejectionPanel
                    record={record}
                    rejectionCount={rejectionCount}
                    onConfirm={(notes) => handleRejectConfirm(record, notes)}
                    onCancel={() => setRejectingId(null)}
                  />
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
