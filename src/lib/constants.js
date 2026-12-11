export const SHIFTS = {
  pagi: {
    id: 1,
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
    id: 2,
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
    id: 3,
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
    id: 4,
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
  { id: 1,  code: 'PKU.GMK',  label: 'General Manager', nama_unit: 'General Manager' },
  { id: 2,  code: 'PKU.GOPC', label: 'Airport Operation Center', nama_unit: 'Airport Operation Center' },
  { id: 3,  code: 'PKU.GQSM', label: 'Airport Quality & Safety Management System', nama_unit: 'Airport Quality & Safety Management System' },
  { id: 4,  code: 'PKU.GBCC', label: 'Branch Communication & CSR', nama_unit: 'Branch Communication & CSR' },
  { id: 5,  code: 'PKU.GLEC', label: 'Legal & Compliance', nama_unit: 'Legal & Compliance' },
  { id: 6,  code: 'PKU.GAGS', label: 'Asset Management & General Services (GAGS)', nama_unit: 'Asset Management & General Services (GAGS)' },
  { id: 7,  code: 'PKU.OOS',  label: 'Airport Operation, Services & Security', nama_unit: 'Airport Operation, Services & Security' },
  { id: 8,  code: 'PKU.OOSA', label: 'Airport Operation Airside', nama_unit: 'Airport Operation Airside' },
  { id: 9,  code: 'PKU.OOSL', label: 'Airport Operation Landside & Terminal Services', nama_unit: 'Airport Operation Landside & Terminal Services' },
  { id: 10, code: 'PKU.OOSR', label: 'Airport Rescue & Fire Fighting', nama_unit: 'Airport Rescue & Fire Fighting' },
  { id: 11, code: 'PKU.OOSC', label: 'Airport Security', nama_unit: 'Airport Security' },
  { id: 12, code: 'PKU.TTE',  label: 'Airport Technical', nama_unit: 'Airport Technical' },
  { id: 13, code: 'PKU.TTEF', label: 'Airport Facilities', nama_unit: 'Airport Facilities' },
  { id: 14, code: 'PKU.TTEQ', label: 'Airport Equipment', nama_unit: 'Airport Equipment' },
  { id: 15, code: 'PKU.TTET', label: 'Airport Technology', nama_unit: 'Airport Technology' },
  { id: 16, code: 'PKU.CCO',  label: 'Airport Commercial', nama_unit: 'Airport Commercial' },
  { id: 17, code: 'PKU.CCOA', label: 'Aero Commercial', nama_unit: 'Aero Commercial' },
  { id: 18, code: 'PKU.CCON', label: 'Non-Aero Commercial', nama_unit: 'Non-Aero Commercial' },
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