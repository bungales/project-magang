import { CheckCircle, Clock, Calendar, Layers } from 'lucide-react'
import Modal from '../ui/Modal'
import { formatTime, formatDate } from '../../lib/utils'
import { SHIFTS } from '../../lib/constants'
import Badge from '../ui/Badge'

const statusConfig = {
  ontime: { label: 'Tepat Waktu', color: 'green' },
  late: { label: 'Terlambat', color: 'yellow' },
  early_leave: { label: 'Pulang Lebih Cepat', color: 'yellow' },
  overtime: { label: 'Lembur', color: 'blue' },
}

export default function SuccessModal({ isOpen, onClose, record }) {
  if (!record) return null
  const shift = SHIFTS[record.shift]
  const status = record.clock_out
    ? (statusConfig[record.clock_out_status] || statusConfig.ontime)
    : (statusConfig[record.clock_in_status] || statusConfig.ontime)

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Absensi Berhasil" size="sm">
      <div className="text-center space-y-4">
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
            <CheckCircle size={36} className="text-green-500" />
          </div>
        </div>

        <div>
          <p className="text-lg font-bold text-gray-900 dark:text-white">{record.user_name}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">{record.unit}</p>
        </div>

        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 space-y-3 text-left">
          <div className="flex items-center gap-3">
            <Clock size={16} className="text-gray-400" />
            <div className="flex-1">
              <p className="text-xs text-gray-400">Waktu</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                {record.clock_out ? formatTime(record.clock_out) : formatTime(record.clock_in)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Layers size={16} className="text-gray-400" />
            <div className="flex-1">
              <p className="text-xs text-gray-400">Shift</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                {shift?.label || record.shift} ({shift?.clockIn} – {shift?.clockOut})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Calendar size={16} className="text-gray-400" />
            <div className="flex-1">
              <p className="text-xs text-gray-400">Jenis</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                {record.clock_out ? 'Clock Out' : 'Clock In'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-center">
          <Badge color={status.color}>{status.label}</Badge>
        </div>

        <button onClick={onClose} className="btn-primary w-full">Tutup</button>
      </div>
    </Modal>
  )
}
