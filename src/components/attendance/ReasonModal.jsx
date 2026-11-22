import { useState } from 'react'
import { AlertTriangle, Clock } from 'lucide-react'
import Modal from '../ui/Modal'

const LATE_REASONS = [
  'Kemacetan lalu lintas',
  'Kendala transportasi',
  'Kondisi kesehatan',
  'Urusan keluarga mendesak',
  'Kondisi cuaca buruk',
  'Lainnya',
]

const EARLY_LEAVE_REASONS = [
  'Kondisi kesehatan',
  'Urusan keluarga mendesak',
  'Izin khusus dari atasan',
  'Keperluan akademik',
  'Lainnya',
]

export default function ReasonModal({ isOpen, onClose, onConfirm, type }) {
  const [reason, setReason] = useState('')
  const [detail, setDetail] = useState('')
  const [error, setError] = useState('')

  const reasons = type === 'late' ? LATE_REASONS : EARLY_LEAVE_REASONS
  const title = type === 'late' ? 'Keterlambatan Clock In' : 'Konfirmasi Pulang Lebih Cepat'
  const desc = type === 'late'
    ? 'Anda melakukan Clock In melebihi jam masuk shift. Harap isi alasan keterlambatan.'
    : 'Anda akan melakukan Clock Out sebelum jam pulang shift. Harap isi alasan pulang lebih cepat.'

  const handleConfirm = () => {
    if (!reason) { setError('Pilih alasan terlebih dahulu.'); return }
    if (!detail.trim()) { setError('Deskripsi tidak boleh kosong.'); return }
    onConfirm({ reason, detail })
    setReason('')
    setDetail('')
    setError('')
  }

  const handleClose = () => {
    setReason('')
    setDetail('')
    setError('')
    onClose()
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title} size="md">
      <div className="space-y-4">
        <div className="flex items-start gap-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
          <AlertTriangle size={18} className="text-yellow-600 dark:text-yellow-400 mt-0.5 shrink-0" />
          <p className="text-sm text-yellow-800 dark:text-yellow-300">{desc}</p>
        </div>

        <div>
          <label className="label">Alasan</label>
          <select value={reason} onChange={(e) => setReason(e.target.value)} className="input-field">
            <option value="">-- Pilih Alasan --</option>
            {reasons.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        <div>
          <label className="label">Deskripsi Tambahan</label>
          <textarea
            rows={3}
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            placeholder="Jelaskan lebih detail..."
            className="input-field resize-none"
          />
        </div>

        {error && <p className="text-sm text-red-500">{error}</p>}

        <div className="flex gap-3 pt-2">
          <button onClick={handleClose} className="btn-secondary flex-1">Batal</button>
          <button onClick={handleConfirm} className="btn-primary flex-1">Konfirmasi</button>
        </div>
      </div>
    </Modal>
  )
}
