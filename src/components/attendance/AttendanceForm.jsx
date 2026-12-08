/**
 * AttendanceForm
 * Halaman absensi yang muncul setelah QR Code peserta berhasil di-scan.
 * Alur: pilih shift → ambil foto wajah → clock-in / clock-out
 *       → jika terlambat/pulang awal → pop-up alasan wajib
 *       → simpan → riwayat kronologis tampil di bawah
 */
import { useState, useEffect, useRef } from 'react'
import {
  Clock, Camera, RefreshCw, CheckCircle, XCircle,
  User, Building, CalendarDays, ArrowLeft, AlertCircle,
} from 'lucide-react'
import { useAttendance } from '../../context/AttendanceContext'
import { useToast } from '../ui/Toast'
import { SHIFTS } from '../../lib/constants'
import {
  getJakartaTime, formatDate, formatTime,
  isLate, isEarlyLeave, getAttendanceStatus, getTodayString,
} from '../../lib/utils'
import ReasonModal from './ReasonModal'

// ── Jam real-time ─────────────────────────────────────────────
function LiveClock() {
  const [now, setNow] = useState(getJakartaTime())
  useEffect(() => {
    const t = setInterval(() => setNow(getJakartaTime()), 1000)
    return () => clearInterval(t)
  }, [])
  return (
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
        {now.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false })}
      </p>
      <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>{formatDate(now)}</p>
    </div>
  )
}

// ── Kamera ambil foto wajah ───────────────────────────────────
function FaceCamera({ onCapture, onClose }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [captured, setCaptured] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    startCam()
    return () => stop()
  }, [])

  const stop = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }

  const startCam = async () => {
    setErr('')
    setReady(false)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.onloadedmetadata = () => setReady(true)
      }
    } catch (e) {
      setErr(
        e.name === 'NotAllowedError'
          ? 'Izin kamera ditolak. Aktifkan izin kamera di pengaturan browser.'
          : 'Kamera tidak dapat diakses.'
      )
    }
  }

  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current || !ready) return
    const v = videoRef.current
    const c = canvasRef.current
    c.width = v.videoWidth || 640
    c.height = v.videoHeight || 480
    const ctx = c.getContext('2d')
    ctx.translate(c.width, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(v, 0, 0, c.width, c.height)
    const url = c.toDataURL('image/jpeg', 0.85)
    setCaptured(url)
    stop()
  }

  const handleRetake = () => {
    setCaptured(null)
    startCam()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div
        className="w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl"
        style={{ backgroundColor: 'var(--white)' }}
      >
        <div className="px-5 pt-5 pb-3">
          <div className="flex items-center gap-2.5 mb-1">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: 'var(--teagreen)' }}
            >
              <Camera size={16} style={{ color: 'var(--text)' }} />
            </div>
            <h2 className="font-bold text-sm" style={{ color: 'var(--text)' }}>Ambil Foto Wajah</h2>
          </div>
          <p className="text-xs" style={{ color: 'var(--muted)' }}>
            Pastikan wajah terlihat jelas sebelum melakukan absensi.
          </p>
        </div>

        <div className="relative mx-5 rounded-xl overflow-hidden bg-black" style={{ aspectRatio: '4/3' }}>
          {err ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-5 text-center">
              <AlertCircle size={40} className="text-red-400" />
              <p className="text-sm text-red-300">{err}</p>
            </div>
          ) : captured ? (
            <img src={captured} alt="Foto wajah" className="w-full h-full object-cover" />
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
                style={{ transform: 'scaleX(-1)' }}
              />
              {!ready && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                  <div className="animate-spin w-8 h-8 border-4 border-white/30 border-t-white rounded-full" />
                </div>
              )}
              {ready && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-36 h-36 border-2 border-white/60 rounded-full" />
                </div>
              )}
            </>
          )}
          {captured && (
            <div className="absolute top-3 right-3 bg-green-500 text-white text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
              <CheckCircle size={12} /> Diambil
            </div>
          )}
        </div>

        <canvas ref={canvasRef} className="hidden" />

        <div className="p-5 space-y-3">
          {!captured && !err && (
            <button
              onClick={handleCapture}
              disabled={!ready}
              className="w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-40"
              style={{ backgroundColor: 'var(--teagreen)', color: 'var(--text)' }}
            >
              <Camera size={17} /> Ambil Foto
            </button>
          )}
          {captured && (
            <div className="flex gap-2">
              <button
                onClick={handleRetake}
                className="flex-1 py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2"
                style={{ border: '1.5px solid var(--beige)', color: 'var(--text)' }}
              >
                <RefreshCw size={16} /> Ulangi
              </button>
              <button
                onClick={() => onCapture(captured)}
                className="flex-1 py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 text-white"
                style={{ backgroundColor: '#22c55e' }}
              >
                <CheckCircle size={16} /> Gunakan
              </button>
            </div>
          )}
          {err && (
            <button
              onClick={startCam}
              className="w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2"
              style={{ backgroundColor: 'var(--teagreen)', color: 'var(--text)' }}
            >
              <RefreshCw size={16} /> Coba Lagi
            </button>
          )}
          <button
            onClick={onClose}
            className="w-full py-2.5 text-sm flex items-center justify-center gap-1.5"
            style={{ color: 'var(--muted)' }}
          >
            <XCircle size={15} /> Batal
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Riwayat kronologis (hari ini) ─────────────────────────────
function TodayHistory({ attendances }) {
  const today = getTodayString()
  const list = [...attendances]
    .filter((a) => a.date === today)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))

  if (list.length === 0) return null

  return (
    <div
      className="rounded-2xl p-4"
      style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)' }}
    >
      <p className="text-xs font-bold uppercase tracking-wide mb-3" style={{ color: 'var(--muted)' }}>
        Riwayat Absensi Hari Ini
      </p>
      <div className="space-y-2">
        {list.map((rec, idx) => (
          <div
            key={rec.id}
            className="flex items-center gap-3 p-3 rounded-xl"
            style={{ backgroundColor: 'var(--cornsilk)', border: '1px solid var(--beige)' }}
          >
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold"
              style={{ backgroundColor: 'var(--teagreen)', color: 'var(--text)' }}
            >
              {idx + 1}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold truncate" style={{ color: 'var(--text)' }}>{rec.user_name}</p>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>
                {SHIFTS[rec.shift]?.label || rec.shift_label || rec.shift}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs font-mono font-semibold" style={{ color: 'var(--text)' }}>
                {formatTime(rec.clock_in)}
                {rec.clock_out ? ` – ${formatTime(rec.clock_out)}` : ''}
              </p>
              <p className="text-xs" style={{ color: rec.clock_out ? '#22c55e' : 'var(--muted)' }}>
                {rec.clock_out ? 'Selesai' : 'Belum clock-out'}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Komponen utama ────────────────────────────────────────────
export default function AttendanceForm({ profile, onDone }) {
  const { clockIn, clockOut, getTodayRecord, attendances } = useAttendance()
  const toast = useToast()

  const [selectedShift, setSelectedShift] = useState('pagi')
  const [capturedPhoto, setCapturedPhoto] = useState(null)
  const [showCamera, setShowCamera] = useState(false)
  const [todayRecord, setTodayRecord] = useState(() => getTodayRecord(profile.id))
  const [reasonModal, setReasonModal] = useState({ open: false, type: '' })
  const [done, setDone] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    setTodayRecord(getTodayRecord(profile.id))
  }, [attendances, profile.id])

  const shift = SHIFTS[selectedShift]
  const canClockIn = !todayRecord
  const canClockOut = todayRecord && !todayRecord.clock_out
  const photoReady = !!capturedPhoto

  // Langkah clock-in: foto wajib dulu
  const handleClockInClick = () => {
    if (submitting) return
    if (!capturedPhoto) {
      setShowCamera(true)
      return
    }
    proceedClockIn()
  }

  const handleCameraCapture = (url) => {
    setCapturedPhoto(url)
    setShowCamera(false)
    proceedClockInWithPhoto(url)
  }

  const proceedClockIn = () => {
    if (isLate(shift)) {
      setReasonModal({ open: true, type: 'late' })
    } else {
      doClockIn(null, capturedPhoto)
    }
  }

  const proceedClockInWithPhoto = (photo) => {
    if (isLate(shift)) {
      setReasonModal({ open: true, type: 'late' })
    } else {
      doClockIn(null, photo)
    }
  }

  const handleClockOutClick = () => {
    if (submitting) return
    if (isEarlyLeave(shift)) {
      setReasonModal({ open: true, type: 'early_leave' })
    } else {
      doClockOut(null)
    }
  }

  const doClockIn = async (reasonData, photo) => {
    if (submitting) return
    setSubmitting(true)
    try {
      const result = await clockIn({
        profile,
        shift: selectedShift,
        method: 'qr',
        reason: reasonData?.reason || null,
        reason_detail: reasonData?.detail || null,
        input_by: profile.name,
        clock_in_photo: photo || capturedPhoto || null,
      })
      if (result.success) {
        setTodayRecord(result.record)
        toast.success(`Clock In berhasil — ${profile.name}`)
      } else {
        toast.error(result.error)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const doClockOut = async (reasonData) => {
    if (submitting) return
    setSubmitting(true)
    try {
      const now = getJakartaTime()
      const coStatus = getAttendanceStatus(shift, 'clock_out', now)
      const result = await clockOut({
        userId: profile.id,
        shift: selectedShift,
        reason: reasonData?.reason || null,
        reason_detail: reasonData?.detail || null,
        status: coStatus,
      })
      if (result.success) {
        setTodayRecord(result.record)
        toast.success(`Clock Out berhasil — ${profile.name}`)
        setDone(true)
      } else {
        toast.error(result.error)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleReasonConfirm = ({ reason, detail }) => {
    setReasonModal({ open: false, type: '' })
    if (reasonModal.type === 'late') doClockIn({ reason, detail }, capturedPhoto)
    else doClockOut({ reason, detail })
  }

  return (
    <>
      <div
        className="min-h-screen py-5 px-4 space-y-5 max-w-2xl mx-auto"
        style={{ backgroundColor: 'var(--cornsilk)' }}
      >
        {/* Tombol kembali */}
        <button
          onClick={onDone}
          className="flex items-center gap-1.5 text-sm font-semibold"
          style={{ color: 'var(--muted)' }}
        >
          <ArrowLeft size={16} /> Kembali ke Scan
        </button>

        {/* Info peserta */}
        <div
          className="rounded-2xl p-4"
          style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--teagreen)' }}
            >
              <User size={20} style={{ color: 'var(--text)' }} />
            </div>
            <div>
              <p className="font-bold text-base" style={{ color: 'var(--text)' }}>{profile.name}</p>
              <p className="text-xs" style={{ color: 'var(--muted)' }}>{profile.intern_id}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-3 pt-3" style={{ borderTop: '1px solid var(--beige)' }}>
            <div className="flex items-start gap-2">
              <Building size={13} style={{ color: 'var(--muted)', marginTop: 2 }} />
              <div>
                <p className="text-xs" style={{ color: 'var(--muted)' }}>Unit</p>
                <p className="text-xs font-bold" style={{ color: 'var(--text)' }}>{profile.unit || '-'}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CalendarDays size={13} style={{ color: 'var(--muted)', marginTop: 2 }} />
              <div>
                <p className="text-xs" style={{ color: 'var(--muted)' }}>Periode</p>
                <p className="text-xs font-bold" style={{ color: 'var(--text)' }}>
                  {profile.period_start && profile.period_end
                    ? `${profile.period_start} s/d ${profile.period_end}`
                    : '-'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Jam real-time */}
        <LiveClock />

        {/* Pilih shift — hanya sebelum clock-in */}
        {!todayRecord && (
          <div
            className="rounded-2xl p-4"
            style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)' }}
          >
            <p className="text-xs font-bold uppercase tracking-wide mb-3" style={{ color: 'var(--muted)' }}>
              Pilih Shift
            </p>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(SHIFTS).map(([key, s]) => (
                <button
                  key={key}
                  onClick={() => setSelectedShift(key)}
                  disabled={submitting}
                  className="p-3 rounded-xl text-left transition-all"
                  style={{
                    border: selectedShift === key ? '2px solid #CCD5AE' : '2px solid #E9EDC9',
                    backgroundColor: selectedShift === key ? '#E9EDC9' : 'var(--cornsilk)',
                  }}
                >
                  <p className="text-sm font-bold" style={{ color: 'var(--text)' }}>{s.label}</p>
                  <p className="text-xs mt-0.5 font-mono" style={{ color: 'var(--muted)' }}>
                    {s.clockIn} – {s.clockOut}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Status hari ini setelah clock-in */}
        {todayRecord && (
          <div
            className="rounded-2xl p-4"
            style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)' }}
          >
            <p className="text-xs font-bold uppercase tracking-wide mb-3" style={{ color: 'var(--muted)' }}>
              Status Absensi Hari Ini
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-2">
                <CheckCircle size={18} className="text-green-500 shrink-0" />
                <div>
                  <p className="text-xs" style={{ color: 'var(--muted)' }}>Clock In</p>
                  <p className="text-sm font-bold font-mono" style={{ color: 'var(--text)' }}>
                    {formatTime(todayRecord.clock_in)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {todayRecord.clock_out
                  ? <CheckCircle size={18} className="text-green-500 shrink-0" />
                  : <XCircle size={18} style={{ color: 'var(--beige)', flexShrink: 0 }} />}
                <div>
                  <p className="text-xs" style={{ color: 'var(--muted)' }}>Clock Out</p>
                  <p className="text-sm font-bold font-mono" style={{ color: 'var(--text)' }}>
                    {todayRecord.clock_out ? formatTime(todayRecord.clock_out) : '--:--'}
                  </p>
                </div>
              </div>
            </div>
            {todayRecord.clock_in_photo && (
              <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--beige)' }}>
                <p className="text-xs mb-2 flex items-center gap-1" style={{ color: 'var(--muted)' }}>
                  <Camera size={12} /> Foto Verifikasi
                </p>
                <img
                  src={todayRecord.clock_in_photo}
                  alt="Foto absensi"
                  className="w-20 h-20 object-cover rounded-xl"
                  style={{ border: '1.5px solid var(--teagreen)' }}
                />
              </div>
            )}
          </div>
        )}

        {/* Tombol kamera — muncul jika belum clock-in dan belum ada foto */}
        {canClockIn && !capturedPhoto && (
          <div
            className="rounded-2xl p-4"
            style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--beige)' }}
          >
            <p className="text-xs font-bold uppercase tracking-wide mb-3" style={{ color: 'var(--muted)' }}>
              Verifikasi Wajah
            </p>
            <p className="text-xs mb-3" style={{ color: 'var(--muted)' }}>
              Ambil foto wajah terlebih dahulu sebelum melakukan absensi.
            </p>
            <button
              onClick={() => setShowCamera(true)}
              disabled={submitting}
              className="w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
              style={{ backgroundColor: 'var(--teagreen)', color: 'var(--text)', border: '1.5px solid var(--teahover)' }}
            >
              <Camera size={18} /> Ambil Foto Wajah
            </button>
          </div>
        )}

        {/* Preview foto yang sudah diambil */}
        {canClockIn && capturedPhoto && (
          <div
            className="rounded-2xl p-4"
            style={{ backgroundColor: 'var(--white)', border: '1.5px solid var(--teagreen)' }}
          >
            <p className="text-xs font-bold uppercase tracking-wide mb-2 flex items-center gap-1.5" style={{ color: 'var(--muted)' }}>
              <Camera size={13} /> Foto Siap
            </p>
            <div className="flex items-center gap-3">
              <img
                src={capturedPhoto}
                alt="Foto wajah"
                className="w-16 h-16 object-cover rounded-xl"
                style={{ border: '2px solid var(--teagreen)' }}
              />
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Foto berhasil diambil</p>
                <button
                  onClick={() => setCapturedPhoto(null)}
                  disabled={submitting}
                  className="text-xs underline mt-0.5 disabled:opacity-50"
                  style={{ color: 'var(--muted)' }}
                >
                  Ambil ulang
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tombol Clock In / Clock Out — muncul setelah foto diambil atau saat clock-out */}
        {(photoReady || canClockOut) && !done && (
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleClockInClick}
              disabled={!canClockIn || submitting}
              className="py-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
              style={{ backgroundColor: 'var(--teagreen)', color: 'var(--text)', border: '1.5px solid var(--teahover)' }}
            >
              <Clock size={18} /> {submitting && canClockIn ? 'Menyimpan...' : 'Clock In'}
            </button>
            <button
              onClick={handleClockOutClick}
              disabled={!canClockOut || submitting}
              className="py-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm text-white"
              style={{ backgroundColor: canClockOut ? '#ef4444' : '#fca5a5' }}
            >
              <Clock size={18} /> {submitting && canClockOut ? 'Menyimpan...' : 'Clock Out'}
            </button>
          </div>
        )}

        {/* Selesai */}
        {done && (
          <div
            className="text-center p-5 rounded-2xl"
            style={{ backgroundColor: 'var(--beige)', border: '1.5px solid var(--teagreen)' }}
          >
            <CheckCircle size={28} className="text-green-500 mx-auto mb-2" />
            <p className="font-bold text-sm" style={{ color: 'var(--text)' }}>Absensi hari ini selesai!</p>
            <button
              onClick={onDone}
              className="mt-3 text-xs underline"
              style={{ color: 'var(--muted)' }}
            >
              Kembali ke halaman awal
            </button>
          </div>
        )}

        {/* Riwayat kronologis hari ini */}
        <TodayHistory attendances={attendances} />
      </div>

      {/* Overlay kamera */}
      {showCamera && (
        <FaceCamera
          onCapture={handleCameraCapture}
          onClose={() => setShowCamera(false)}
        />
      )}

      {/* Modal alasan */}
      <ReasonModal
        isOpen={reasonModal.open}
        onClose={() => setReasonModal({ open: false, type: '' })}
        onConfirm={handleReasonConfirm}
        type={reasonModal.type}
      />
    </>
  )
}