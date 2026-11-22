export const SHIFTS = {
  kantor: {
    label: 'Kantor',
    clockIn: '08:00',
    clockOut: '17:00',
    clockInHour: 8,
    clockInMinute: 0,
    clockOutHour: 17,
    clockOutMinute: 0,
  },
  pagi: {
    label: 'Pagi',
    clockIn: '07:00',
    clockOut: '14:00',
    clockInHour: 7,
    clockInMinute: 0,
    clockOutHour: 14,
    clockOutMinute: 0,
  },
  siang: {
    label: 'Siang',
    clockIn: '12:00',
    clockOut: '19:00',
    clockInHour: 12,
    clockInMinute: 0,
    clockOutHour: 19,
    clockOutMinute: 0,
  },
  ps: {
    label: 'Pagi Siang (PS)',
    clockIn: '07:00',
    clockOut: '19:00',
    clockInHour: 7,
    clockInMinute: 0,
    clockOutHour: 19,
    clockOutMinute: 0,
  },
}

export const ATTENDANCE_STATUS = {
  ontime: { label: 'Tepat Waktu', color: 'green' },
  late: { label: 'Terlambat', color: 'yellow' },
  early_leave: { label: 'Pulang Cepat', color: 'yellow' },
  overtime: { label: 'Lembur', color: 'blue' },
  pending: { label: 'Menunggu Verifikasi', color: 'gray' },
  rejected: { label: 'Ditolak', color: 'red' },
  approved: { label: 'Disetujui', color: 'green' },
}

export const ROLES = {
  intern: 'intern',
  admin: 'admin',
  pic: 'pic',
}

export const UNITS = [
  'SDM & Umum',
  'Keuangan',
  'Operasional Bandara',
  'IT & Teknologi',
  'Keamanan (Avsec)',
  'Pelayanan Pelanggan',
  'Teknik & Pemeliharaan',
  'Komersial & Bisnis',
  'Hukum & Kepatuhan',
  'Komunikasi & Humas',
]

export const AREAS = [
  'Terminal 1',
  'Terminal 2',
  'Terminal 3',
  'Area Kargo',
  'Gedung Administrasi',
  'Area Apron',
  'Kantor Pusat',
]
