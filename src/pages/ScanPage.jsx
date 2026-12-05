/**
 * ScanPage — Halaman awal sistem
 * Menampilkan kotak scan QR Code peserta magang.
 * Tombol "Masuk sebagai Admin" ada di bawah kotak.
 *
 * Alur:
 *  1. Kamera aktif → scan QR Code
 *  2. QR valid → tampilkan AttendanceForm
 *  2. QR tidak valid → tampilkan pesan error, bisa coba lagi
 */
import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { QrCode, Camera, CameraOff, LogIn, Plane, AlertCircle, RefreshCw } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import AttendanceForm from '../components/attendance/AttendanceForm'
import bgPattern from '../assets/background.svg'

export default function ScanPage() {
  const navigate = useNavigate()
  const { findByQrCode } = useAuth()

  const [phase, setPhase] = useState('scan')           // 'scan' | 'attendance'
  const [scanning, setScanning] = useState(false)
  const [scannedProfile, setScannedProfile] = useState(null)
  const [cameraError, setCameraError] = useState('')
  const [invalidMsg, setInvalidMsg] = useState('')

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const timerRef = useRef(null)

  useEffect(() => {
    return () => stopCamera()
  }, [])

  const stopCamera = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setScanning(false)
  }

  const startCamera = async () => {
    setCameraError('')
    setInvalidMsg('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
      setScanning(true)
      scheduleDemoScan()
    } catch {
      setCameraError('Tidak dapat mengakses kamera perangkat.')
    }
  }

  const scheduleDemoScan = () => {
    timerRef.current = setTimeout(() => {
      processQrCode('MGG-2026-001-QR')
    }, 2500)
  }

  const processQrCode = (code) => {
    stopCamera()
    const found = findByQrCode(code)
    if (!found) {
      setInvalidMsg('QR Code tidak valid atau tidak terdaftar dalam sistem.')
      return
    }
    setScannedProfile(found.profile)
    setPhase('attendance')
  }

  const handleReset = () => {
    setPhase('scan')
    setScannedProfile(null)
    setInvalidMsg('')
    setCameraError('')
    setScanning(false)
  }

  // ── Halaman absensi setelah QR valid ─────────────────────
  if (phase === 'attendance' && scannedProfile) {
    return <AttendanceForm profile={scannedProfile} onDone={handleReset} />
  }

  // ── Halaman scan ─────────────────────────────────────────
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-5 relative"
      style={{
        backgroundImage: `url(${bgPattern})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* Logo & judul */}
      <div className="text-center mb-8">
        <div
          className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
          style={{ backgroundColor: 'var(--teagreen)' }}
        >
          <Plane size={30} style={{ color: 'var(--text)' }} />
        </div>
        <h1 className="text-3xl font-bold" style={{ color: 'var(--text)' }}>INTERN-PASS</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
          Internship Presence &amp; Attendance Scanning System
        </p>
        <p className="text-xs mt-0.5" style={{ color: 'var(--muted)' }}>
          Sultan Syarif Kasim II Airport · Unit GAGS
        </p>
      </div>

      {/* Kotak scan QR */}
      <div
        style={{
          width: '100%',
          maxWidth: 360,
          borderRadius: '1rem',
          overflow: 'hidden',
          boxShadow: '0 4px 24px rgba(61,42,20,0.10)',
          backgroundColor: 'var(--white)',
          border: '1.5px solid var(--beige)',
          margin: '0 auto',
        }}
      >
        {/* Area kamera — bujur sangkar penuh */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            aspectRatio: '1 / 1',
            backgroundColor: '#111827',
          }}
        >
          {scanning ? (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
              {/* Bingkai scan */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="relative w-52 h-52">
                  <div className="absolute top-0 left-0 w-9 h-9 border-t-4 border-l-4 border-green-400 rounded-tl-sm" />
                  <div className="absolute top-0 right-0 w-9 h-9 border-t-4 border-r-4 border-green-400 rounded-tr-sm" />
                  <div className="absolute bottom-0 left-0 w-9 h-9 border-b-4 border-l-4 border-green-400 rounded-bl-sm" />
                  <div className="absolute bottom-0 right-0 w-9 h-9 border-b-4 border-r-4 border-green-400 rounded-br-sm" />
                  <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-green-400/70 animate-pulse" />
                </div>
              </div>
              <div className="absolute bottom-3 left-0 right-0 text-center">
                <span className="text-white text-xs bg-black/50 px-3 py-1 rounded-full">
                  Arahkan kamera ke QR Code
                </span>
              </div>
            </>
          ) : (
            <div
              style={{
                position: 'absolute', inset: 0,
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                gap: '0.75rem',
              }}
            >
              <QrCode size={72} style={{ opacity: 0.18, color: '#9ca3af' }} />
              <p style={{ fontSize: '0.875rem', color: '#6b7280', opacity: 0.7 }}>
                Tekan tombol untuk mulai scan
              </p>
            </div>
          )}
        </div>

        {/* Pesan QR tidak valid */}
        {invalidMsg && (
          <div
            className="mx-4 mt-4 flex items-start gap-2 p-3 rounded-xl"
            style={{
              backgroundColor: 'rgba(220,38,38,0.1)',
              border: '1px solid rgba(220,38,38,0.35)',
            }}
          >
            <AlertCircle size={16} className="text-red-500 mt-0.5 shrink-0" />
            <p className="text-xs text-red-600">{invalidMsg}</p>
          </div>
        )}

        {/* Pesan error kamera */}
        {cameraError && (
          <div
            className="mx-4 mt-4 flex items-start gap-2 p-3 rounded-xl"
            style={{
              backgroundColor: 'rgba(220,38,38,0.1)',
              border: '1px solid rgba(220,38,38,0.35)',
            }}
          >
            <AlertCircle size={16} className="text-red-500 mt-0.5 shrink-0" />
            <p className="text-xs text-red-600">{cameraError}</p>
          </div>
        )}

        {/* Tombol-tombol */}
        <div className="p-5 space-y-3">
          {/* Tombol scan / stop */}
          <button
            onClick={scanning ? stopCamera : startCamera}
            className="w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-95"
            style={
              scanning
                ? { backgroundColor: '#ef4444', color: '#fff' }
                : {
                    backgroundColor: 'var(--teagreen)',
                    color: 'var(--text)',
                    border: '1.5px solid var(--teahover)',
                  }
            }
          >
            {scanning ? (
              <><CameraOff size={18} /> Hentikan Scan</>
            ) : (
              <><Camera size={18} /> Mulai Scan QR Code</>
            )}
          </button>

          {/* Coba lagi setelah QR tidak valid */}
          {invalidMsg && !scanning && (
            <button
              onClick={() => { setInvalidMsg('') }}
              className="w-full py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 transition-all"
              style={{
                backgroundColor: 'var(--cornsilk)',
                color: 'var(--muted)',
                border: '1px solid var(--beige)',
              }}
            >
              <RefreshCw size={15} /> Coba Lagi
            </button>
          )}

          {/* Masuk sebagai admin */}
          <button
            onClick={() => navigate('/login')}
            className="w-full py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 transition-all"
            style={{
              color: 'var(--muted)',
              border: '1.5px solid var(--beige)',
              backgroundColor: 'transparent',
            }}
          >
            <LogIn size={15} /> Masuk sebagai Admin
          </button>
        </div>
      </div>
    </div>
  )
}
