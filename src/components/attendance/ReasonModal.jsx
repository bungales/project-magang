import { useState, useRef } from 'react'
import { AlertTriangle, Paperclip, X, Image } from 'lucide-react'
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
  const [proofFile, setProofFile] = useState(null)   // opsional
  const [proofPreview, setProofPreview] = useState(null)
  const [error, setError] = useState('')
  const fileInputRef = useRef(null)

  const reasons = type === 'late' ? LATE_REASONS : EARLY_LEAVE_REASONS
  const title = type === 'late' ? 'Peringatan: Terlambat Clock In' : 'Peringatan: Pulang Lebih Awal'
  const desc =
    type === 'late'
      ? 'Anda melakukan Clock In melewati jam masuk shift. Wajib mengisi alasan sebelum absensi diproses.'
      : 'Anda akan Clock Out sebelum jadwal shift berakhir. Wajib mengisi alasan sebelum absensi diproses.'

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('File bukti harus berupa gambar (jpg, png, dll).')
      return
    }
    setProofFile(file)
    const reader = new FileReader()
    reader.onload = (ev) => setProofPreview(ev.target.result)
    reader.readAsDataURL(file)
    setError('')
  }

  const removeProof = () => {
    setProofFile(null)
    setProofPreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleConfirm = () => {
    if (!reason) { setError('Pilih alasan terlebih dahulu.'); return }
    if (!detail.trim()) { setError('Deskripsi tidak boleh kosong.'); return }
    onConfirm({ reason, detail, proof: proofPreview || null })
    resetForm()
  }

  const resetForm = () => {
    setReason('')
    setDetail('')
    setProofFile(null)
    setProofPreview(null)
    setError('')
  }

  const handleClose = () => {
    resetForm()
    onClose()
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title} size="md">
      <div className="space-y-4">

        {/* Banner peringatan */}
        <div
          className="flex items-start gap-3 p-3 rounded-xl"
          style={{
            backgroundColor: 'rgba(234,179,8,0.12)',
            border: '1px solid rgba(234,179,8,0.4)',
          }}
        >
          <AlertTriangle size={18} className="text-yellow-600 mt-0.5 shrink-0" />
          <p className="text-sm" style={{ color: '#92400e' }}>{desc}</p>
        </div>

        {/* Pilih alasan */}
        <div>
          <label className="label">Alasan <span className="text-red-500">*</span></label>
          <select
            value={reason}
            onChange={(e) => { setReason(e.target.value); setError('') }}
            className="input-field"
          >
            <option value="">-- Pilih Alasan --</option>
            {reasons.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>

        {/* Deskripsi */}
        <div>
          <label className="label">Deskripsi <span className="text-red-500">*</span></label>
          <textarea
            rows={3}
            value={detail}
            onChange={(e) => { setDetail(e.target.value); setError('') }}
            placeholder="Jelaskan lebih detail..."
            className="input-field resize-none"
          />
        </div>

        {/* Unggah bukti — opsional */}
        <div>
          <label className="label flex items-center gap-1.5">
            <Paperclip size={13} style={{ color: 'var(--muted)' }} />
            Unggah Bukti
            <span className="text-xs font-normal ml-1" style={{ color: 'var(--muted)' }}>(opsional)</span>
          </label>

          {proofPreview ? (
            <div className="relative inline-block mt-1">
              <img
                src={proofPreview}
                alt="Bukti"
                className="w-28 h-28 object-cover rounded-xl"
                style={{ border: '1.5px solid var(--teagreen)' }}
              />
              <button
                onClick={removeProof}
                className="absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center text-white"
                style={{ backgroundColor: '#ef4444' }}
              >
                <X size={12} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-1 w-full py-3 rounded-xl text-sm flex items-center justify-center gap-2 transition-all"
              style={{
                border: '2px dashed var(--beige)',
                color: 'var(--muted)',
                backgroundColor: 'var(--cornsilk)',
              }}
            >
              <Image size={16} /> Pilih Foto Bukti
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {error && (
          <p className="text-sm text-red-500">{error}</p>
        )}

        <div className="flex gap-3 pt-2">
          <button onClick={handleClose} className="btn-secondary flex-1">Batal</button>
          <button onClick={handleConfirm} className="btn-primary flex-1">Konfirmasi</button>
        </div>
      </div>
    </Modal>
  )
}
