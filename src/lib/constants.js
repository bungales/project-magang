export const SHIFTS = {
  pagi: {
    label: 'Pagi (P)',
    short: 'P',
    clockIn: '07:00',
    clockOut: '14:00',
    clockInHour: 7,
    clockInMinute: 0,
    clockOutHour: 14,
    clockOutMinute: 0,
  },
  ps: {
    label: 'Pagi-Siang (PS)',
    short: 'PS',
    clockIn: '07:30',
    clockOut: '17:00',
    clockInHour: 7,
    clockInMinute: 30,
    clockOutHour: 17,
    clockOutMinute: 0,
  },
  kantor: {
    label: 'Kantor (K)',
    short: 'K',
    clockIn: '07:30',
    clockOut: '16:30',
    clockInHour: 7,
    clockInMinute: 30,
    clockOutHour: 16,
    clockOutMinute: 30,
  },
  siang: {
    label: 'Siang (S)',
    short: 'S',
    clockIn: '12:00',
    clockOut: '19:00',
    clockInHour: 12,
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
  { code: 'PKU.GMK',  label: 'General Manager' },
  { code: 'PKU.GOPC', label: 'Airport Operation Center' },
  { code: 'PKU.GQSM', label: 'Airport Quality & Safety Management System' },
  { code: 'PKU.GBCC', label: 'Branch Communication & CSR' },
  { code: 'PKU.GLEC', label: 'Legal & Compliance' },
  { code: 'PKU.GAGS', label: 'Asset Management & General Services (GAGS)' },
  { code: 'PKU.OOS',  label: 'Airport Operation, Services & Security' },
  { code: 'PKU.OOSA', label: 'Airport Operation Airside' },
  { code: 'PKU.OOSL', label: 'Airport Operation Landside & Terminal Services' },
  { code: 'PKU.OOSR', label: 'Airport Rescue & Fire Fighting' },
  { code: 'PKU.OOSC', label: 'Airport Security' },
  { code: 'PKU.TTE',  label: 'Airport Technical' },
  { code: 'PKU.TTEF', label: 'Airport Facilities' },
  { code: 'PKU.TTEQ', label: 'Airport Equipment' },
  { code: 'PKU.TTET', label: 'Airport Technology' },
  { code: 'PKU.CCO',  label: 'Airport Commercial' },
  { code: 'PKU.CCOA', label: 'Aero Commercial' },
  { code: 'PKU.CCON', label: 'Non-Aero Commercial' },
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
