import { useState, useEffect } from 'react'
import { Clock, CheckCircle, XCircle, Camera } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useAttendance } from '../../context/AttendanceContext'
import { useToast } from '../ui/Toast'
import { SHIFTS } from '../../lib/constants'
import {
  getJakartaTime, getTimeString, formatDate,
  isLate, isEarlyLeave, isOvertime, getAttendanceStatus
} from '../../lib/utils'
import ReasonModal from './ReasonModal'
import SuccessModal from './SuccessModal'
import CameraVerification from './CameraVerification'
import LoadingSpinner from '../ui/LoadingSpinner'

export default function ManualAttendance({ inputBy }) {
  const { profile } = useAuth()
  const { clockIn, clockOut, getTodayRecord } = useAttendance()
  const toast = useToast()

  const [selectedShift, setSelectedShift] = useState('kantor')
  const [currentTime, setCurrentTime] = useState(getJakartaTime())
  const [todayRecord, setTodayRecord] = useState(null)
  const [loading, setLoading] = useState(false)

  // State kamera — muncul sebelum Clock In
  const [showCamera, setShowCamera] = useState(false)
  const [capturedPhoto, setCapturedPhoto] = useState(null)

  const [reasonModal, setReasonModal] = useState({ open: false, type: '' })
  const [successModal, setSuccessModal] = useState({ open: false, record: null })

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(getJakartaTime()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    setTodayRecord(getTodayRecord(profile.id))
  }, [profile.id])

  const canClockIn = !todayRecord
  const canClockOut = todayRecord && !todayRecord.clock_out

  const shift = SHIFTS[selectedShift]

  // Langkah 1: tombol Clock In → buka kamera (kalau belum ada foto)
  const handleClockIn = () => {
    if (!capturedPhoto) {
      setShowCamera(true)
      return
    }
    // Sudah ada foto → lanjut validasi keterlambatan
    proceedClockIn()
  }

  // Dipanggil setelah foto diambil dari CameraVerification
  const handleCameraCapture = (photoDataUrl) => {
    setCapturedPhoto(photoDataUrl)
    setShowCamera(false)
    // Langsung lanjut ke validasi keterlambatan
    proceedClockIn(photoDataUrl)
  }

  const proceedClockIn = (photo) => {
    if (isLate(shift)) {
      setReasonModal({ open: true, type: 'late' })
    } else {
      doClockIn(null, photo ?? capturedPhoto)
    }
  }

  const handleClockOut = () => {
    if (isEarlyLeave(shift)) {
      setReasonModal({ open: true, type: 'early_leave' })
    } else {
      doClockOut()
    }
  }

  const doClockIn = (reasonData, photo) => {
    setLoading(true)
    const result = clockIn({
      profile,
      shift: selectedShift,
      method: 'manual',
      reason: reasonData?.reason || null,
      reason_detail: reasonData?.detail || null,
      input_by: inputBy || profile.name,
      clock_in_photo: photo || capturedPhoto || null,
    })
    setLoading(false)
    if (result.success) {
      setTodayRecord(result.record)
      setSuccessModal({ open: true, record: result.record })
      toast.success('Clock In berhasil dicatat!')
    } else {
      toast.error(result.error)
    }
  }

  const doClockOut = (reasonData) => {
    setLoading(true)
    const coStatus = getAttendanceStatus(shift, 'clock_out', currentTime)
    const result = clockOut({
      userId: profile.id,
      shift: selectedShift,
      reason: reasonData?.reason || null,
      reason_detail: reasonData?.detail || null,
      status: coStatus,
    })
    setLoading(false)
    if (result.success) {
      setTodayRecord(result.record)
      setSuccessModal({ open: true, record: result.record })
      toast.success('Clock Out berhasil dicatat!')
    } else {
      toast.error(result.error)
    }
  }

  const handleReasonConfirm = ({ reason, detail }) => {
    setReasonModal({ open: false, type: '' })
    if (reasonModal.type === 'late') doClockIn({ reason, detail }, capturedPhoto)
    else doClockOut({ reason, detail })
  }

  return (
    <>
      <div className="space-y-5">
        {/* Live Clock */}
        <div
          className="rounded-2xl p-5 text-center"
          style={{
            background: 'linear-gradient(135deg, #CCD5AE 0%, #E9EDC9 100%)',
            border: '1.5px solid #CCD5AE',
          }}
        >
          <p className="text-xs uppercase tracking-widest mb-1" style={{ color: 'var(--muted)' }}>
            Waktu Saat Ini (WIB)
          </p>
          <p className="text-4xl font-bold font-mono tabular-nums" style={{ color: 'var(--text)' }}>
            {currentTime.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false })}
          </p>
          <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{formatDate(currentTime)}</p>
        </div>

        {/* Status today */}
        {todayRecord && (
          <div className="rounded-2xl p-4" style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)' }}>
            <p className="text-xs font-bold uppercase tracking-wide mb-3" style={{ color: 'var(--muted)' }}>
              Status Hari Ini
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2.5">
                {todayRecord.clock_in
                  ? <CheckCircle size={18} className="text-green-500 shrink-0" />
                  : <XCircle size={18} style={{ color: 'var(--beige)', flexShrink: 0 }} />}
                <div>
                  <p className="text-xs" style={{ color: 'var(--muted)' }}>Clock In</p>
                  <p className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                    {todayRecord.clock_in
                      ? new Date(todayRecord.clock_in).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
                      : '--:--'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                {todayRecord.clock_out
                  ? <CheckCircle size={18} className="text-green-500 shrink-0" />
                  : <XCircle size={18} style={{ color: 'var(--beige)', flexShrink: 0 }} />}
                <div>
                  <p className="text-xs" style={{ color: 'var(--muted)' }}>Clock Out</p>
                  <p className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                    {todayRecord.clock_out
                      ? new Date(todayRecord.clock_out).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
                      : '--:--'}
                  </p>
                </div>
              </div>
            </div>
            {todayRecord.clock_in_photo && (
              <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--beige)' }}>
                <p className="text-xs mb-2 flex items-center gap-1" style={{ color: 'var(--muted)' }}>
                  <Camera size={12} /> Foto Verifikasi Clock In
                </p>
                <img
                  src={todayRecord.clock_in_photo}
                  alt="Foto verifikasi clock in"
                  className="w-20 h-20 object-cover rounded-xl"
                  style={{ border: '1.5px solid var(--teagreen)' }}
                />
              </div>
            )}
          </div>
        )}

        {/* Shift selector */}
        <div className="rounded-2xl p-4" style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)' }}>
          <p className="label">Pilih Shift Hari Ini</p>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(SHIFTS).map(([key, s]) => (
              <button
                key={key}
                onClick={() => setSelectedShift(key)}
                disabled={!!todayRecord}
                className="p-3 rounded-xl text-left transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  border: selectedShift === key ? '2px solid #CCD5AE' : '2px solid #E9EDC9',
                  backgroundColor: selectedShift === key ? '#E9EDC9' : 'var(--cornsilk)',
                }}
              >
                <p className="text-sm font-bold" style={{ color: 'var(--text)' }}>{s.label}</p>
                <p className="text-xs mt-0.5 font-mono" style={{ color: 'var(--muted)' }}>{s.clockIn} – {s.clockOut}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Info user */}
        <div className="rounded-2xl p-4" style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)' }}>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>Nama</p>
              <p className="font-bold" style={{ color: 'var(--text)' }}>{profile.name}</p>
            </div>
            <div>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>Unit Kerja</p>
              <p className="font-bold" style={{ color: 'var(--text)' }}>{profile.unit}</p>
            </div>
            {inputBy && inputBy !== profile.name && (
              <div className="col-span-2">
                <p className="text-xs" style={{ color: 'var(--muted)' }}>Diinput oleh</p>
                <p className="font-bold" style={{ color: 'var(--text)' }}>{inputBy}</p>
              </div>
            )}
          </div>
        </div>

        {/* Foto preview */}
        {capturedPhoto && canClockIn && (
          <div className="rounded-2xl p-4" style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--teagreen)' }}>
            <p className="text-xs font-bold uppercase tracking-wide mb-2 flex items-center gap-1.5" style={{ color: 'var(--muted)' }}>
              <Camera size={13} /> Foto Verifikasi Siap
            </p>
            <div className="flex items-center gap-3">
              <img src={capturedPhoto} alt="Foto verifikasi"
                className="w-16 h-16 object-cover rounded-xl"
                style={{ border: '2px solid var(--teagreen)' }} />
              <div className="flex-1">
                <p className="text-xs font-semibold" style={{ color: 'var(--text)' }}>Foto berhasil diambil</p>
                <button onClick={() => setCapturedPhoto(null)}
                  className="text-xs underline mt-0.5" style={{ color: 'var(--muted)' }}>
                  Ambil ulang
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Petunjuk kamera */}
        {!capturedPhoto && canClockIn && (
          <div className="flex items-start gap-2.5 p-3 rounded-xl"
            style={{ backgroundColor: 'var(--beige)', border: '1px solid var(--teagreen)' }}>
            <Camera size={16} style={{ color: 'var(--muted)', marginTop: 2, flexShrink: 0 }} />
            <p className="text-xs" style={{ color: 'var(--muted)' }}>
              Sebelum Clock In, kamu akan diminta mengambil foto untuk verifikasi kehadiran fisik di area kerja.
            </p>
          </div>
        )}

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleClockIn}
            disabled={!canClockIn || loading}
            className="py-4 rounded-xl font-bold text-sm transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm active:scale-95"
            style={{ backgroundColor: 'var(--teagreen)', color: 'var(--text)', border: '1.5px solid var(--teahover)' }}
          >
            {loading ? <LoadingSpinner size="sm" /> : <Clock size={18} />}
            Clock In
          </button>
          <button
            onClick={handleClockOut}
            disabled={!canClockOut || loading}
            className="py-4 rounded-xl font-bold text-sm transition-all duration-200 flex items-center justify-center gap-2 shadow-sm active:scale-95 text-white"
            style={{
              backgroundColor: !canClockOut || loading ? '#fca5a5' : '#ef4444',
              cursor: !canClockOut || loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? <LoadingSpinner size="sm" /> : <Clock size={18} />}
            Clock Out
          </button>
        </div>

        {todayRecord?.clock_out && (
          <div className="text-center p-4 rounded-2xl"
            style={{ backgroundColor: 'var(--beige)', border: '1.5px solid var(--teagreen)' }}>
            <CheckCircle size={24} className="text-green-500 mx-auto mb-2" />
            <p className="text-sm font-bold" style={{ color: 'var(--text)' }}>Absensi hari ini selesai!</p>
          </div>
        )}

        <ReasonModal
          isOpen={reasonModal.open}
          onClose={() => setReasonModal({ open: false, type: '' })}
          onConfirm={handleReasonConfirm}
          type={reasonModal.type}
        />

        <SuccessModal
          isOpen={successModal.open}
          onClose={() => setSuccessModal({ open: false, record: null })}
          record={successModal.record}
        />
      </div>

      {/* Kamera overlay — di luar div utama agar full screen */}
      {showCamera && (
        <CameraVerification
          onCapture={handleCameraCapture}
          onClose={() => setShowCamera(false)}
        />
      )}
    </>
  )
}
