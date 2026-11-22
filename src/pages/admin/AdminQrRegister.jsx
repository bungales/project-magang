import { useState } from 'react'
import { QrCode, Search, CheckCircle, Camera, User } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/ui/Toast'
import Badge from '../../components/ui/Badge'

export default function AdminQrRegister() {
  const { getAllInterns, updateQrCode } = useAuth()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [qrCode, setQrCode] = useState('')
  const [scanning, setScanning] = useState(false)
  const [success, setSuccess] = useState(false)

  const interns = getAllInterns()
  const filtered = interns.filter((i) =>
    !search ||
    i.name.toLowerCase().includes(search.toLowerCase()) ||
    i.intern_id.toLowerCase().includes(search.toLowerCase())
  )

  const handleSelect = (intern) => {
    setSelected(intern)
    setQrCode('')
    setSuccess(false)
    setScanning(false)
  }

  const handleSimulateScan = () => {
    setScanning(true)
    setTimeout(() => {
      const code = `${selected.intern_id}-QR`
      setQrCode(code)
      setScanning(false)
      toast.success('QR Code berhasil dipindai!')
    }, 1500)
  }

  const handleSave = () => {
    if (!qrCode.trim()) {
      toast.error('QR Code tidak boleh kosong.')
      return
    }
    updateQrCode(selected.id, qrCode.trim())
    setSuccess(true)
    toast.success(`QR Code berhasil didaftarkan untuk ${selected.name}`)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Registrasi QR Code</h1>
        <p className="text-sm text-gray-500 mt-0.5">Hubungkan kartu pass bandara (Avsec) dengan akun magang</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Left: intern selector */}
        <div className="space-y-4">
          <div className="card p-5">
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Pilih Anak Magang</p>
            <div className="relative mb-3">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama / ID..." className="input-field pl-9 text-sm" />
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {filtered.map((intern) => (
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
                    <p className="text-xs text-gray-400">{intern.intern_id} · {intern.unit}</p>
                  </div>
                  {intern.qr_code && <CheckCircle size={15} className="text-green-500 shrink-0" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: QR registration */}
        <div>
          {!selected ? (
            <div className="card p-8 flex flex-col items-center justify-center text-center h-full">
              <QrCode size={48} className="text-gray-200 dark:text-gray-600 mb-3" />
              <p className="text-gray-400 text-sm">Pilih anak magang terlebih dahulu</p>
            </div>
          ) : success ? (
            <div className="card p-8 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                <CheckCircle size={32} className="text-green-500" />
              </div>
              <p className="font-semibold text-gray-900 dark:text-white">QR Code Berhasil Didaftarkan!</p>
              <p className="text-sm text-gray-500">{selected.name}</p>
              <code className="text-xs bg-gray-100 dark:bg-gray-700 px-3 py-1.5 rounded-lg">{qrCode}</code>
              <button onClick={() => { setSelected(null); setSuccess(false) }} className="btn-primary mt-2">
                Daftarkan QR Lain
              </button>
            </div>
          ) : (
            <div className="card p-5 space-y-5">
              <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-gray-700">
                <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
                  <User size={18} className="text-primary-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">{selected.name}</p>
                  <p className="text-xs text-gray-400">{selected.intern_id} · {selected.unit}</p>
                </div>
                {selected.qr_code && (
                  <Badge color="green" className="ml-auto">Sudah Ada QR</Badge>
                )}
              </div>

              {selected.qr_code && (
                <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg text-xs text-yellow-700 dark:text-yellow-300">
                  QR saat ini: <code className="font-mono">{selected.qr_code}</code>
                  <br />Mendaftarkan QR baru akan menggantikan yang lama.
                </div>
              )}

              {/* Scan area */}
              <div className="border-2 border-dashed border-gray-200 dark:border-gray-600 rounded-xl p-6 text-center">
                {scanning ? (
                  <div className="space-y-2">
                    <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="text-sm text-gray-500">Memindai QR Code...</p>
                  </div>
                ) : qrCode ? (
                  <div className="space-y-2">
                    <CheckCircle size={32} className="mx-auto text-green-500" />
                    <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">QR Terpindai</p>
                    <code className="text-xs bg-gray-100 dark:bg-gray-700 px-3 py-1 rounded">{qrCode}</code>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <QrCode size={40} className="mx-auto text-gray-300 dark:text-gray-600" />
                    <p className="text-xs text-gray-400">Klik scan atau input manual</p>
                  </div>
                )}
              </div>

              <button onClick={handleSimulateScan} disabled={scanning}
                className="w-full flex items-center justify-center gap-2 py-2.5 border-2 border-primary-300 text-primary-600 dark:text-primary-400 rounded-xl hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all text-sm font-medium disabled:opacity-50">
                <Camera size={16} /> Scan QR Code Kartu Pass
              </button>

              <div>
                <label className="label">Atau Input Kode Manual</label>
                <input value={qrCode} onChange={(e) => setQrCode(e.target.value)}
                  placeholder="Masukkan kode QR dari kartu pass Avsec"
                  className="input-field text-sm font-mono" />
              </div>

              <button onClick={handleSave} className="btn-primary w-full">
                Simpan Registrasi QR
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
