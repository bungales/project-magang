import { useState, useEffect, useRef } from 'react'
import { QrCode, Camera, CameraOff, CheckCircle, User, Building, MapPin, Calendar } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useAttendance } from '../../context/AttendanceContext'
import { useToast } from '../ui/Toast'
import { getJakartaTime, getAttendanceStatus, getTodayString } from '../../lib/utils'
import { SHIFTS } from '../../lib/constants'
import SuccessModal from './SuccessModal'
import LoadingSpinner from '../ui/LoadingSpinner'

export default function QrAttendance() {
  const { profile, findByQrCode } = useAuth()
  const { clockIn, clockOut, getTodayRecord } = useAttendance()
  const toast = useToast()

  const [scanning, setScanning] = useState(false)
  const [manualCode, setManualCode] = useState('')
  const [scannedProfile, setScannedProfile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [successModal, setSuccessModal] = useState({ open: false, record: null })
  const [cameraError, setCameraError] = useState('')
  const [useManual, setUseManual] = useState(false)
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const scannerRef = useRef(null)

  useEffect(() => {
    return () => stopCamera()
  }, [])

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setScanning(false)
  }

  const startCamera = async () => {
    setCameraError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
      setScanning(true)
      simulateQrScan()
    } catch (err) {
      setCameraError('Tidak dapat mengakses kamera. Gunakan input manual.')
      setUseManual(true)
    }
  }

  // Simulate QR scan for demo
  const simulateQrScan = () => {
    if (profile.qr_code) {
      setTimeout(() => {
        processQrCode(profile.qr_code)
      }, 2500)
    }
  }

  const processQrCode = (code) => {
    stopCamera()
    const found = findByQrCode(code)
    if (!found) {
      toast.error('QR Code tidak ditemukan dalam sistem.')
      return
    }
    setScannedProfile(found.profile)
  }

  const handleManualSubmit = (e) => {
    e.preventDefault()
    if (!manualCode.trim()) return
    processQrCode(manualCode.trim())
  }

  const handleConfirmAttendance = () => {
    if (!scannedProfile) return
    setLoading(true)

    const now = getJakartaTime()
    const today = getTodayString()
    const todayRecord = getTodayRecord(scannedProfile.id)

    // Auto-determine shift based on current hour
    const hour = now.getHours()
    let shift = 'kantor'
    if (hour < 10) shift = 'pagi'
    else if (hour >= 12 && hour < 15) shift = 'siang'
    else if (hour >= 7 && hour < 10) shift = 'pagi'

    if (todayRecord && !todayRecord.clock_out) {
      // Clock Out
      const s = SHIFTS[todayRecord.shift]
      const status = getAttendanceStatus(s, 'clock_out', now)
      const result = clockOut({
        userId: scannedProfile.id,
        shift: todayRecord.shift,
        status,
      })
      setLoading(false)
      if (result.success) {
        setSuccessModal({ open: true, record: result.record })
        setScannedProfile(null)
        toast.success('Clock Out via QR berhasil!')
      } else {
        toast.error(result.error)
      }
    } else if (!todayRecord) {
      // Clock In
      const result = clockIn({
        profile: scannedProfile,
        shift,
        method: 'qr',
        input_by: scannedProfile.name,
      })
      setLoading(false)
      if (result.success) {
        setSuccessModal({ open: true, record: result.record })
        setScannedProfile(null)
        toast.success('Clock In via QR berhasil!')
      } else {
        toast.error(result.error)
      }
    } else {
      setLoading(false)
      toast.warning('Absensi hari ini sudah lengkap.')
      setScannedProfile(null)
    }
  }

  return (
    <div className="space-y-5">
      {/* QR Scanner area */}
      {!scannedProfile && (
        <>
          {!useManual ? (
            <div className="card overflow-hidden">
              <div className="relative aspect-square max-h-72 bg-gray-900 flex items-center justify-center">
                {scanning ? (
                  <>
                    <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                    {/* Scanner overlay */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="relative w-48 h-48">
                        <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-green-400" />
                        <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-green-400" />
                        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-green-400" />
                        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-green-400" />
                        <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-green-400/70 animate-pulse" />
                      </div>
                    </div>
                    <div className="absolute bottom-3 left-0 right-0 text-center">
                      <p className="text-white text-xs bg-black/50 inline-block px-3 py-1 rounded-full">Arahkan kamera ke QR Code kartu pass</p>
                    </div>
                  </>
                ) : (
                  <div className="text-center text-gray-400 p-8">
                    <QrCode size={64} className="mx-auto mb-3 opacity-30" />
                    <p className="text-sm">Kamera belum aktif</p>
                  </div>
                )}
              </div>
              <div className="p-4 flex gap-3">
                <button
                  onClick={scanning ? stopCamera : startCamera}
                  className={`flex-1 py-2.5 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-all ${
                    scanning
                      ? 'bg-red-500 hover:bg-red-600 text-white'
                      : 'bg-primary-600 hover:bg-primary-700 text-white'
                  }`}
                >
                  {scanning ? <><CameraOff size={16} /> Stop</> : <><Camera size={16} /> Aktifkan Kamera</>}
                </button>
                <button onClick={() => setUseManual(true)} className="btn-secondary px-4 text-sm">
                  Manual
                </button>
              </div>
              {cameraError && <p className="px-4 pb-3 text-xs text-red-500">{cameraError}</p>}
            </div>
          ) : (
            <div className="card p-5">
              <div className="text-center mb-4">
                <QrCode size={40} className="mx-auto text-primary-500 mb-2" />
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Input Kode QR Manual</p>
                <p className="text-xs text-gray-400">Masukkan kode yang tertera pada kartu pass bandara</p>
              </div>
              <form onSubmit={handleManualSubmit} className="flex gap-2">
                <input
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Contoh: MGG-2026-001-QR"
                  className="input-field flex-1 text-sm"
                />
                <button type="submit" className="btn-primary px-4 text-sm whitespace-nowrap">Cek</button>
              </form>
              <button onClick={() => setUseManual(false)} className="text-xs text-primary-600 mt-2 hover:underline">
                Gunakan kamera
              </button>
            </div>
          )}
        </>
      )}

      {/* Scanned profile info */}
      {scannedProfile && (
        <div className="card p-5 space-y-4 animate-slide-up">
          <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-gray-700">
            <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
              <User size={20} className="text-primary-600 dark:text-primary-400" />
            </div>
            <div>
              <p className="font-semibold text-gray-900 dark:text-white">{scannedProfile.name}</p>
              <p className="text-xs text-gray-400">{scannedProfile.intern_id}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-start gap-2">
              <MapPin size={14} className="text-gray-400 mt-0.5" />
              <div>
                <p className="text-xs text-gray-400">Area Kerja</p>
                <p className="font-medium text-gray-900 dark:text-white">{scannedProfile.area}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Building size={14} className="text-gray-400 mt-0.5" />
              <div>
                <p className="text-xs text-gray-400">Instansi</p>
                <p className="font-medium text-gray-900 dark:text-white text-xs">{scannedProfile.institution}</p>
              </div>
            </div>
            <div className="col-span-2 flex items-start gap-2">
              <Calendar size={14} className="text-gray-400 mt-0.5" />
              <div>
                <p className="text-xs text-gray-400">Periode Magang</p>
                <p className="font-medium text-gray-900 dark:text-white">
                  {scannedProfile.period_start} s/d {scannedProfile.period_end}
                </p>
              </div>
            </div>
          </div>

          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-xs text-blue-700 dark:text-blue-300">
            {getTodayRecord(scannedProfile.id)
              ? getTodayRecord(scannedProfile.id)?.clock_out
                ? '✓ Absensi hari ini sudah lengkap'
                : '→ Akan melakukan Clock Out'
              : '→ Akan melakukan Clock In'}
          </div>

          <div className="flex gap-3">
            <button onClick={() => setScannedProfile(null)} className="btn-secondary flex-1">Batal</button>
            <button
              onClick={handleConfirmAttendance}
              disabled={loading}
              className="btn-primary flex-1 flex items-center justify-center gap-2"
            >
              {loading ? <LoadingSpinner size="sm" /> : <CheckCircle size={16} />}
              Konfirmasi
            </button>
          </div>
        </div>
      )}

      <SuccessModal
        isOpen={successModal.open}
        onClose={() => setSuccessModal({ open: false, record: null })}
        record={successModal.record}
      />
    </div>
  )
}
