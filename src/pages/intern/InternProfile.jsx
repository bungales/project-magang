import { User, Building, MapPin, Calendar, Shield, QrCode, Tag } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import Badge from '../../components/ui/Badge'

export default function InternProfile() {
  const { profile } = useAuth()

  const fields = [
    { icon: User, label: 'Nama Lengkap', value: profile.name },
    { icon: Tag, label: 'ID Magang', value: profile.intern_id },
    { icon: Building, label: 'Unit Kerja', value: profile.unit },
    { icon: MapPin, label: 'Area Kerja', value: profile.area },
    { icon: Building, label: 'Instansi', value: profile.institution },
    { icon: Calendar, label: 'Periode Magang', value: `${profile.period_start} s/d ${profile.period_end}` },
    { icon: User, label: 'PIC / Pembimbing', value: profile.pic || '-' },
    { icon: QrCode, label: 'QR Code', value: profile.qr_code || 'Belum didaftarkan' },
  ]

  return (
    <div className="py-5 space-y-5 animate-fade-in">
      {/* Avatar */}
      <div className="card p-6 text-center">
        <div className="w-20 h-20 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center mx-auto mb-3">
          <User size={36} className="text-primary-600 dark:text-primary-400" />
        </div>
        <p className="text-xl font-bold text-gray-900 dark:text-white">{profile.name}</p>
        <div className="flex justify-center mt-2">
          <Badge color={profile.role === 'admin' ? 'blue' : profile.role === 'pic' ? 'purple' : 'green'}>
            {profile.role === 'admin' ? 'Supervisor SDM' : profile.role === 'pic' ? 'PIC' : 'Anak Magang'}
          </Badge>
        </div>
      </div>

      {/* Info fields */}
      <div className="card divide-y divide-gray-100 dark:divide-gray-700">
        {fields.map(({ icon: Icon, label, value }) => (
          <div key={label} className="flex items-center gap-3 p-4">
            <div className="w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center shrink-0">
              <Icon size={16} className="text-gray-500 dark:text-gray-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-400">{label}</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{value}</p>
            </div>
          </div>
        ))}
      </div>

      {!profile.qr_code && (
        <div className="card p-4 border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-900/20">
          <div className="flex items-start gap-3">
            <QrCode size={18} className="text-yellow-600 dark:text-yellow-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-yellow-800 dark:text-yellow-300">QR Code Belum Terdaftar</p>
              <p className="text-xs text-yellow-700 dark:text-yellow-400 mt-0.5">
                Hubungi Supervisor SDM untuk mendaftarkan kartu pass bandara Anda.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
