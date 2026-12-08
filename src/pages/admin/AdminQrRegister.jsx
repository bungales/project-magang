import { useState, useEffect, useRef } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { QrCode, Search, CheckCircle, Sparkles, User, Download, RefreshCw } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import Badge from '../../components/ui/Badge'

function generateUniqueQrToken(intern) {
  const baseId = (intern?.intern_id || `PST-${String(intern?.id || 1).padStart(3, '0')}`).toUpperCase()
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase()
  return `${baseId}-${rand}`
}

export default function AdminQrRegister() {
  const { getAllInterns, updateQrCode } = useAuth()
  const toast = useToast()

  const [interns, setInterns] = useState([])
  const [loadingInterns, setLoadingInterns] = useState(true)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [qrCode, setQrCode] = useState('')
  const [saving, setSaving] = useState(false)

  const qrWrapperRef = useRef(null)

  const fetchInterns = async (keepSelectedId = null) => {
    try {
      setLoadingInterns(true)
      const data = await getAllInterns()
      const list = Array.isArray(data) ? data : []
      setInterns(list)

      if (keepSelectedId) {
        const updated = list.find((item) => item.id === keepSelectedId)
        if (updated) {
          setSelected(updated)
          setQrCode(updated.qr_code || '')
        }
      }
    } catch (error) {
      console.error('Gagal mengambil data peserta:', error)
      toast.error('Gagal memuat daftar peserta magang.')
      setInterns([])
    } finally {
      setLoadingInterns(false)
    }
  }

  useEffect(() => {
    fetchInterns()
  }, [])

  const filtered = interns.filter(
    (i) =>
      !search ||
      i.name?.toLowerCase().includes(search.toLowerCase()) ||
      i.intern_id?.toLowerCase().includes(search.toLowerCase()) ||
      i.qr_code?.toLowerCase().includes(search.toLowerCase())
  )

  // Saat klik nama peserta:
  // - Jika sudah punya QR di DB -> langsung tampilkan gambar QR-nya
  // - Jika belum punya QR -> otomatis generate & langsung simpan ke DB
  const handleSelect = async (intern) => {
    setSelected(intern)

    if (intern.qr_code) {
      setQrCode(intern.qr_code)
      return
    }

    const newCode = generateUniqueQrToken(intern)
    setQrCode(newCode)

    try {
      setSaving(true)
      await updateQrCode(intern.id, newCode)
      toast.success(`QR Code otomatis digenerate untuk ${intern.name}`)
      await fetchInterns(intern.id)
    } catch (error) {
      console.error('Gagal auto-generate QR:', error)
      toast.error(error.message || 'Gagal menyimpan QR Code otomatis.')
    } finally {
      setSaving(false)
    }
  }

  // Tombol Generate QR Baru (mengganti QR lama)
  const handleGenerateNewQr = async () => {
    if (!selected || saving) return
    const newCode = generateUniqueQrToken(selected)
    setQrCode(newCode)

    try {
      setSaving(true)
      await updateQrCode(selected.id, newCode)
      toast.success(`QR Code baru (${newCode}) tersimpan untuk ${selected.name}`)
      await fetchInterns(selected.id)
    } catch (error) {
      console.error('Gagal generate ulang QR:', error)
      toast.error(error.message || 'Gagal menyimpan QR Code baru.')
    } finally {
      setSaving(false)
    }
  }

  // Simpan jika admin mengubah kode secara manual
  const handleSaveManual = async () => {
    if (!selected || !qrCode.trim()) {
      toast.error('Kode QR tidak boleh kosong.')
      return
    }

    try {
      setSaving(true)
      const trimmed = qrCode.trim()
      await updateQrCode(selected.id, trimmed)
      toast.success(`QR Code berhasil diperbarui untuk ${selected.name}`)
      await fetchInterns(selected.id)
    } catch (error) {
      console.error('Gagal menyimpan QR manual:', error)
      toast.error(error.message || 'Gagal menyimpan QR Code.')
    } finally {
      setSaving(false)
    }
  }

  // Unduh Kartu Pass QR PNG lengkap untuk diberikan ke peserta magang
  const handleDownloadCard = () => {
    const sourceCanvas = qrWrapperRef.current?.querySelector('canvas')
    if (!sourceCanvas || !selected || !qrCode) {
      toast.error('Gambar QR belum siap diunduh.')
      return
    }

    const cardCanvas = document.createElement('canvas')
    cardCanvas.width = 600
    cardCanvas.height = 760
    const ctx = cardCanvas.getContext('2d')

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, cardCanvas.width, cardCanvas.height)

    ctx.fillStyle = '#d9ed92'
    ctx.fillRect(0, 0, cardCanvas.width, 130)

    ctx.fillStyle = '#1f2937'
    ctx.font = 'bold 30px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('INTERN-PASS', 300, 62)

    ctx.fillStyle = '#374151'
    ctx.font = '16px sans-serif'
    ctx.fillText('Sultan Syarif Kasim II Airport · Unit GAGS', 300, 96)

    const qrSize = 360
    ctx.drawImage(sourceCanvas, (cardCanvas.width - qrSize) / 2, 175, qrSize, qrSize)

    ctx.fillStyle = '#111827'
    ctx.font = 'bold 28px sans-serif'
    ctx.fillText(selected.name || 'Peserta Magang', 300, 585)

    ctx.fillStyle = '#6b7280'
    ctx.font = '18px sans-serif'
    ctx.fillText(`${selected.intern_id || ''} · ${selected.unit || 'Unit Magang'}`, 300, 620)

    ctx.fillStyle = '#166534'
    ctx.font = 'bold 22px monospace'
    ctx.fillText(qrCode, 300, 665)

    ctx.fillStyle = '#9ca3af'
    ctx.font = '14px sans-serif'
    ctx.fillText('Tunjukkan QR Code ini saat Clock In / Clock Out', 300, 720)

    const url = cardCanvas.toDataURL('image/png')
    const link = document.createElement('a')
    link.href = url
    link.download = `QR-PASS-${(selected.name || 'Peserta').replace(/\s+/g, '_')}.png`
    link.click()
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Generate &amp; Registrasi QR Code</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Pilih peserta untuk melihat, generate otomatis, dan unduh Kartu QR Code
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Kiri: Daftar Anak Magang */}
        <div className="card p-5">
          <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Pilih Anak Magang</p>
          <div className="relative mb-3">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama / ID..."
              className="input-field pl-9 text-sm"
            />
          </div>

          <div className="space-y-2 max-h-96 overflow-y-auto">
            {loadingInterns ? (
              <p className="text-xs text-gray-400 text-center py-6">Memuat daftar anak magang...</p>
            ) : filtered.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-6">Tidak ada anak magang ditemukan.</p>
            ) : (
              filtered.map((intern) => (
                <button
                  key={intern.id}
                  onClick={() => handleSelect(intern)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all border-2 ${
                    selected?.id === intern.id
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                      : 'border-transparent hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  <div className="w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center shrink-0">
                    <User size={15} className="text-gray-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{intern.name}</p>
                    <p className="text-xs text-gray-400">
                      {intern.intern_id} · {intern.unit || '-'}
                      {intern.qr_code ? ` · ${intern.qr_code}` : ' · Belum ada QR (Klik untuk Auto-Generate)'}
                    </p>
                  </div>
                  {intern.qr_code && <CheckCircle size={15} className="text-green-500 shrink-0" />}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Kanan: Preview Gambar QR & Auto-Generate */}
        <div>
          {!selected ? (
            <div className="card p-8 flex flex-col items-center justify-center text-center h-full min-h-[340px]">
              <QrCode size={48} className="text-gray-200 dark:text-gray-600 mb-3" />
              <p className="text-gray-400 text-sm">Pilih anak magang terlebih dahulu</p>
            </div>
          ) : (
            <div className="card p-5 space-y-4">
              {/* Header Nama Peserta */}
              <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-gray-700">
                <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
                  <User size={18} className="text-primary-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">{selected.name}</p>
                  <p className="text-xs text-gray-400">{selected.intern_id} · {selected.unit || '-'}</p>
                </div>
                {selected.qr_code && (
                  <Badge color="green" className="ml-auto">Sudah Ada QR</Badge>
                )}
              </div>

              {selected.qr_code && (
                <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg text-xs text-yellow-700 dark:text-yellow-300">
                  QR saat ini: <code className="font-mono font-semibold">{selected.qr_code}</code>
                  <br />Klik <strong>Otomatis Generate QR Baru</strong> jika ingin mengganti dengan kode baru.
                </div>
              )}

              {/* Gambar QR Code Asli */}
              <div className="border-2 border-dashed border-gray-200 dark:border-gray-600 rounded-xl p-5 flex flex-col items-center justify-center text-center bg-gray-50/50 dark:bg-gray-800/40">
                {qrCode ? (
                  <div ref={qrWrapperRef} className="flex flex-col items-center space-y-2">
                    <div className="p-3 bg-white rounded-xl border border-gray-200 shadow-xs">
                      <QRCodeCanvas value={qrCode} size={180} level="H" includeMargin />
                    </div>
                    <code className="text-xs font-mono font-bold text-gray-800 bg-white border border-gray-200 px-3 py-1 rounded-lg">
                      {qrCode}
                    </code>
                  </div>
                ) : (
                  <div className="py-6 flex flex-col items-center gap-2">
                    <RefreshCw size={24} className="animate-spin text-gray-400" />
                    <p className="text-xs text-gray-400">Menyiapkan QR Code...</p>
                  </div>
                )}
              </div>

              {/* Tombol Download Kartu PNG untuk diberikan ke peserta */}
              <button
                type="button"
                onClick={handleDownloadCard}
                disabled={!qrCode || saving}
                className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Download size={16} /> Download Kartu QR (.png) untuk Peserta
              </button>

              {/* Tombol Otomatis Generate QR */}
              <button
                type="button"
                onClick={handleGenerateNewQr}
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 py-2.5 border-2 border-primary-300 text-primary-600 dark:text-primary-400 rounded-xl hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all text-sm font-medium disabled:opacity-50"
              >
                <Sparkles size={16} /> {saving ? 'Menyimpan...' : 'Otomatis Generate QR Baru'}
              </button>

              {/* Input Manual (Opsional jika ingin kode khusus) */}
              <div className="pt-2 border-t border-gray-100 dark:border-gray-700">
                <label className="label">Atau Input Kode Manual</label>
                <div className="flex gap-2">
                  <input
                    value={qrCode}
                    onChange={(e) => setQrCode(e.target.value)}
                    placeholder="Masukkan kode QR khusus"
                    className="input-field text-sm font-mono flex-1"
                  />
                  <button
                    type="button"
                    onClick={handleSaveManual}
                    disabled={saving || !qrCode.trim() || qrCode.trim() === selected.qr_code}
                    className="px-4 py-2 rounded-xl text-sm font-semibold bg-gray-800 text-white disabled:opacity-40"
                  >
                    Simpan
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}