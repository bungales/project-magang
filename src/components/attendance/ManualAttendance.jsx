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
        <div className="card p-5 text-center bg-gradient-to-br from-primary-400 to-primary-600 text-gray-900 border-0">
          <p className="text-xs uppercase tracking-widest text-gray-700 mb-1">Waktu Saat Ini (WIB)</p>
          <p className="text-4xl font-bold font-mono tabular-nums text-gray-900">
            {currentTime.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false })}
          </p>
          <p className="text-sm text-gray-700 mt-1">{formatDate(currentTime)}</p>
        </div>

        {/* Status today */}
        {todayRecord && (
          <div className="card p-4">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Status Hari Ini</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2.5">
                {todayRecord.clock_in
                  ? <CheckCircle size={18} className="text-green-500 shrink-0" />
                  : <XCircle size={18} className="text-gray-300 shrink-0" />}
                <div>
                  <p className="text-xs text-gray-400">Clock In</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {todayRecord.clock_in
                      ? new Date(todayRecord.clock_in).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
                      : '--:--'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                {todayRecord.clock_out
                  ? <CheckCircle size={18} className="text-green-500 shrink-0" />
                  : <XCircle size={18} className="text-gray-300 shrink-0" />}
                <div>
                  <p className="text-xs text-gray-400">Clock Out</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {todayRecord.clock_out
                      ? new Date(todayRecord.clock_out).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
                      : '--:--'}
                  </p>
                </div>
              </div>
            </div>

            {/* Tampilkan thumbnail foto clock in */}
            {todayRecord.clock_in_photo && (
              <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                <p className="text-xs text-gray-400 mb-2 flex items-center gap-1">
                  <Camera size={12} /> Foto Verifikasi Clock In
                </p>
                <img
                  src={todayRecord.clock_in_photo}
                  alt="Foto verifikasi clock in"
                  className="w-20 h-20 object-cover rounded-lg border border-gray-200 dark:border-gray-600"
                />
              </div>
            )}
          </div>
        )}

        {/* Shift selector */}
        <div className="card p-4">
          <p className="label">Pilih Shift Hari Ini</p>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(SHIFTS).map(([key, s]) => (
              <button
                key={key}
                onClick={() => setSelectedShift(key)}
                disabled={!!todayRecord}
                className={`p-3 rounded-xl border-2 text-left transition-all ${
                  selectedShift === key
                    ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-gray-100 dark:border-gray-700 hover:border-gray-200'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <p className={`text-sm font-semibold ${selectedShift === key ? 'text-primary-600 dark:text-primary-400' : 'text-gray-700 dark:text-gray-300'}`}>{s.label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{s.clockIn} – {s.clockOut}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Info user */}
        <div className="card p-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-gray-400">Nama</p>
              <p className="font-semibold text-gray-900 dark:text-white">{profile.name}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">Unit Kerja</p>
              <p className="font-semibold text-gray-900 dark:text-white">{profile.unit}</p>
            </div>
            {inputBy && inputBy !== profile.name && (
              <div className="col-span-2">
                <p className="text-xs text-gray-400">Diinput oleh</p>
                <p className="font-semibold text-gray-900 dark:text-white">{inputBy}</p>
              </div>
            )}
          </div>
        </div>

        {/* Foto preview (sebelum clock in dikonfirmasi) */}
        {capturedPhoto && canClockIn && (
          <div className="card p-4">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
              <Camera size={13} className="text-green-500" />
              Foto Verifikasi Siap
            </p>
            <div className="flex items-center gap-3">
              <img
                src={capturedPhoto}
                alt="Foto verifikasi"
                className="w-16 h-16 object-cover rounded-xl border-2 border-green-300 dark:border-green-700"
              />
              <div className="flex-1">
                <p className="text-xs text-green-600 dark:text-green-400 font-medium">Foto berhasil diambil</p>
                <button
                  onClick={() => { setCapturedPhoto(null) }}
                  className="text-xs text-gray-400 hover:text-gray-600 underline mt-0.5"
                >
                  Ambil ulang
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Petunjuk kamera (saat belum ada foto dan belum clock in) */}
        {!capturedPhoto && canClockIn && (
          <div className="flex items-start gap-2.5 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-800">
            <Camera size={16} className="text-blue-500 mt-0.5 shrink-0" />
            <p className="text-xs text-blue-700 dark:text-blue-300">
              Sebelum Clock In, kamu akan diminta mengambil foto untuk verifikasi kehadiran fisik di area kerja.
            </p>
          </div>
        )}

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={handleClockIn}
            disabled={!canClockIn || loading}
            className="py-4 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
          >
            {loading ? <LoadingSpinner size="sm" /> : <Clock size={18} />}
            Clock In
          </button>
          <button
            onClick={handleClockOut}
            disabled={!canClockOut || loading}
            className="py-4 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 text-white disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
          >
            {loading ? <LoadingSpinner size="sm" /> : <Clock size={18} />}
            Clock Out
          </button>
        </div>

        {todayRecord?.clock_out && (
          <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-xl">
            <CheckCircle size={24} className="text-green-500 mx-auto mb-2" />
            <p className="text-sm font-semibold text-green-700 dark:text-green-400">Absensi hari ini selesai!</p>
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
