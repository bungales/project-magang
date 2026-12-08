import { useState, useEffect } from 'react'
import { Users, Clock, TrendingUp, AlertCircle, CheckCircle, Calendar } from 'lucide-react'
import { useAttendance } from '../../context/AttendanceContext'
import { useAuth } from '../../context/AuthContext'
import { formatDate, getJakartaTime } from '../../lib/utils'
import StatCard from '../../components/ui/StatCard'
import Badge from '../../components/ui/Badge'
import { SHIFTS } from '../../lib/constants'

const statusColor = { ontime: 'green', late: 'yellow', early_leave: 'yellow', overtime: 'blue', pending: 'gray', approved: 'green', rejected: 'red' }
const statusLabel = { ontime: 'Tepat Waktu', late: 'Terlambat', early_leave: 'Pulang Cepat', overtime: 'Lembur', pending: 'Pending', approved: 'Disetujui', rejected: 'Ditolak' }

export default function AdminDashboard() {
  const { attendances, getStats } = useAttendance()
  const { getAllInterns } = useAuth()
  const [interns, setInterns] = useState([])

  useEffect(() => {
    let mounted = true
    const fetchInterns = async () => {
      try {
        const data = await getAllInterns()
        if (mounted) {
          setInterns(Array.isArray(data) ? data : [])
        }
      } catch (err) {
        console.error('Gagal mengambil total anak magang:', err)
        if (mounted) setInterns([])
      }
    }
    fetchInterns()
    return () => {
      mounted = false
    }
  }, [])

  const stats = getStats()
  const now = getJakartaTime()

  const todayRecords = attendances
    .filter((a) => {
      const today = now.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' })
      return new Date(a.date).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' }) === today
    })
    .slice(0, 5)

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{formatDate(now)}</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard title="Total Anak Magang" value={interns.length} icon={Users}        color="blue"   subtitle="Terdaftar" />
        <StatCard title="Hadir Hari Ini"    value={stats.today}   icon={Calendar}      color="green"  subtitle="Sudah absen" />
        <StatCard title="Tepat Waktu"       value={stats.ontime}  icon={CheckCircle}   color="green"  subtitle="Hari ini" />
        <StatCard title="Terlambat"         value={stats.late}    icon={AlertCircle}   color="yellow" subtitle="Hari ini" />
        <StatCard title="Lembur"            value={stats.overtime}icon={TrendingUp}    color="purple" subtitle="Hari ini" />
        <StatCard title="Perlu Verifikasi"  value={stats.pending} icon={Clock}         color="red"    subtitle="Menunggu" />
      </div>

      {/* Recent attendance */}
      <div className="rounded-2xl p-5 border shadow-sm" style={{ backgroundColor: '#FFFFFF', borderColor: '#E9EDC9' }}>
        <h2 className="text-sm font-bold mb-4" style={{ color: '#5C3A1E' }}>Absensi Terbaru Hari Ini</h2>
        {todayRecords.length === 0 ? (
          <div className="text-center py-8">
            <Calendar size={40} className="mx-auto text-gray-200 dark:text-gray-600 mb-2" />
            <p className="text-sm text-gray-400">Belum ada absensi hari ini</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-400 border-b border-gray-100 dark:border-gray-700">
                  <th className="text-left pb-2 pr-4 font-medium">Nama</th>
                  <th className="text-left pb-2 pr-4 font-medium">Unit</th>
                  <th className="text-left pb-2 pr-4 font-medium">Shift</th>
                  <th className="text-left pb-2 pr-4 font-medium">Clock In</th>
                  <th className="text-left pb-2 pr-4 font-medium">Status</th>
                  <th className="text-left pb-2 font-medium">Verifikasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-700/50">
                {todayRecords.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                    <td className="py-2.5 pr-4 font-medium text-gray-900 dark:text-white">{r.user_name}</td>
                    <td className="py-2.5 pr-4 text-gray-500 dark:text-gray-400">{r.unit}</td>
                    <td className="py-2.5 pr-4">
                      <span className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded">
                        {SHIFTS[r.shift]?.label || r.shift}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs">
                      {r.clock_in ? new Date(r.clock_in).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : '-'}
                    </td>
                    <td className="py-2.5 pr-4">
                      <Badge color={statusColor[r.clock_in_status] || 'gray'}>
                        {statusLabel[r.clock_in_status] || '-'}
                      </Badge>
                    </td>
                    <td className="py-2.5">
                      <Badge color={statusColor[r.verification_status] || 'gray'}>
                        {statusLabel[r.verification_status] || '-'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Shift summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Object.entries(SHIFTS).map(([key, s]) => {
          const count = attendances.filter((a) => a.shift === key && a.date === now.toISOString().slice(0, 10)).length
          return (
            <div key={key} className="rounded-2xl p-4 border shadow-sm"
              style={{ backgroundColor: '#FFFFFF', borderColor: '#E9EDC9' }}>
              <p className="text-xs font-bold" style={{ color: '#9A6F3F' }}>{s.label}</p>
              <p className="text-2xl font-bold mt-1" style={{ color: '#3D2210' }}>{count}</p>
              <p className="text-xs font-mono mt-0.5" style={{ color: '#9A7A5A' }}>{s.clockIn} – {s.clockOut}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}