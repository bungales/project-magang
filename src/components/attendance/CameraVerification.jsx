import { useRef, useState, useEffect, useCallback } from 'react'
import { Camera, RefreshCw, CheckCircle, XCircle, AlertCircle } from 'lucide-react'

/**
 * CameraVerification
 * Menampilkan live preview kamera dan meminta user mengambil foto
 * sebagai bukti kehadiran fisik sebelum Clock In.
 *
 * Props:
 *  onCapture(photoDataUrl) — dipanggil saat foto berhasil diambil
 *  onClose()               — dipanggil saat user membatalkan
 */
export default function CameraVerification({ onCapture, onClose }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)

  const [phase, setPhase] = useState('preview') // 'preview' | 'captured' | 'error'
  const [capturedPhoto, setCapturedPhoto] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [facingMode, setFacingMode] = useState('user') // 'user' (depan) | 'environment' (belakang)
  const [cameraReady, setCameraReady] = useState(false)

  const startCamera = useCallback(async (mode) => {
    // Hentikan stream lama dulu
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setCameraReady(false)
    setErrorMsg('')

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.onloadedmetadata = () => setCameraReady(true)
      }
    } catch (err) {
      const msg =
        err.name === 'NotAllowedError'
          ? 'Izin kamera ditolak. Aktifkan izin kamera di pengaturan browser.'
          : err.name === 'NotFoundError'
          ? 'Kamera tidak ditemukan pada perangkat ini.'
          : `Gagal mengakses kamera: ${err.message}`
      setErrorMsg(msg)
      setPhase('error')
    }
  }, [])

  useEffect(() => {
    startCamera(facingMode)
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
      }
    }
  }, [facingMode, startCamera])

  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current || !cameraReady) return
    const video = videoRef.current
    const canvas = canvasRef.current
    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    const ctx = canvas.getContext('2d')
    // Mirror bila kamera depan agar tampilan natural
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
    setCapturedPhoto(dataUrl)
    setPhase('captured')
    // Matikan kamera setelah foto diambil
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }

  const handleRetake = () => {
    setCapturedPhoto(null)
    setPhase('preview')
    startCamera(facingMode)
  }

  const handleConfirm = () => {
    onCapture(capturedPhoto)
  }

  const toggleCamera = () => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'))
    setPhase('preview')
    setCapturedPhoto(null)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 animate-fade-in">
      <div className="w-full max-w-sm bg-white dark:bg-gray-900 rounded-2xl overflow-hidden shadow-2xl">

        {/* Header */}
        <div className="px-5 pt-5 pb-3">
          <div className="flex items-center gap-2.5 mb-1">
            <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-lg flex items-center justify-center">
              <Camera size={16} className="text-primary-600 dark:text-primary-400" />
            </div>
            <h2 className="font-bold text-gray-900 dark:text-white text-sm">Verifikasi Kehadiran</h2>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Ambil foto untuk memastikan kamu berada di kantor/area kerja.
          </p>
        </div>

        {/* Camera / photo area */}
        <div className="relative mx-5 rounded-xl overflow-hidden bg-black aspect-[4/3]">
          {phase === 'error' ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-5 text-center">
              <AlertCircle size={40} className="text-red-400" />
              <p className="text-sm text-red-300">{errorMsg}</p>
            </div>
          ) : phase === 'captured' && capturedPhoto ? (
            <img src={capturedPhoto} alt="Foto absensi" className="w-full h-full object-cover" />
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
              />
              {!cameraReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/60">
                  <div className="animate-spin w-8 h-8 border-4 border-white/30 border-t-white rounded-full" />
                </div>
              )}
            </>
          )}

          {/* Overlay guide frame */}
          {phase === 'preview' && cameraReady && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-40 h-40 border-2 border-white/60 rounded-full" />
            </div>
          )}

          {/* Captured badge */}
          {phase === 'captured' && (
            <div className="absolute top-3 right-3 bg-green-500 text-white text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1">
              <CheckCircle size={12} /> Foto diambil
            </div>
          )}
        </div>

        {/* Hidden canvas for capture */}
        <canvas ref={canvasRef} className="hidden" />

        {/* Controls */}
        <div className="p-5 space-y-3">
          {phase === 'preview' && (
            <div className="flex gap-2">
              <button
                onClick={handleCapture}
                disabled={!cameraReady || phase === 'error'}
                className="flex-1 py-3 bg-primary-600 hover:bg-primary-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <Camera size={17} /> Ambil Foto
              </button>
              <button
                onClick={toggleCamera}
                title="Ganti kamera"
                className="px-3.5 py-3 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RefreshCw size={17} />
              </button>
            </div>
          )}

          {phase === 'captured' && (
            <div className="flex gap-2">
              <button
                onClick={handleRetake}
                className="flex-1 py-3 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-semibold text-sm rounded-xl flex items-center justify-center gap-2 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RefreshCw size={16} /> Ulangi
              </button>
              <button
                onClick={handleConfirm}
                className="flex-1 py-3 bg-green-500 hover:bg-green-600 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <CheckCircle size={16} /> Gunakan Foto
              </button>
            </div>
          )}

          {phase === 'error' && (
            <button
              onClick={() => startCamera(facingMode)}
              className="w-full py-3 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw size={16} /> Coba Lagi
            </button>
          )}

          <button
            onClick={onClose}
            className="w-full py-2.5 text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors flex items-center justify-center gap-1.5"
          >
            <XCircle size={15} /> Batal
          </button>
        </div>
      </div>
    </div>
  )
}
