import { createContext, useContext, useEffect, useState } from 'react'
import { useAuthStore } from '../store/useAuthStore'

const AuthContext = createContext(null)

// Mock users for demo (frontend only)
const MOCK_USERS = [
  {
    id: 'admin-001',
    email: 'admin@internpass.id',
    password: 'admin123',
    profile: {
      id: 'admin-001',
      name: 'Supervisor GAGS',
      role: 'admin',
      unit: 'GAGS',
      area: 'Gedung Administrasi',
      intern_id: 'ADM-001',
      institution: 'Sultan Syarif Kasim II Airport',
      period_start: '2026-01-01',
      period_end: '2026-12-31',
      pic: null,
      qr_code: null,
      avatar: null,
    },
  },
  {
    id: 'intern-001',
    email: 'budi@intern.id',
    password: 'intern123',
    profile: {
      id: 'intern-001',
      name: 'Budi Santoso',
      role: 'intern',
      unit: 'IT & Teknologi',
      area: 'Terminal 2',
      intern_id: 'MGG-2026-001',
      institution: 'Universitas Riau',
      period_start: '2026-07-01',
      period_end: '2026-09-30',
      pic: 'Pak Rudi',
      qr_code: 'MGG-2026-001-QR',
      avatar: null,
    },
  },
  {
    id: 'pic-001',
    email: 'pic@internpass.id',
    password: 'pic123',
    profile: {
      id: 'pic-001',
      name: 'Rudi Hartono',
      role: 'pic',
      unit: 'IT & Teknologi',
      area: 'Terminal 2',
      intern_id: 'PIC-001',
      institution: 'Sultan Syarif Kasim II Airport',
      period_start: '2026-01-01',
      period_end: '2026-12-31',
      pic: null,
      qr_code: null,
      avatar: null,
    },
  },
]

export function AuthProvider({ children }) {
  const { user, profile, setUser, setProfile, logout: storeLogout, initDarkMode } = useAuthStore()
  const [loading, setLoading] = useState(false)
  const [registeredUsers, setRegisteredUsers] = useState(() => {
    const saved = localStorage.getItem('ipas-registered-users')
    return saved ? JSON.parse(saved) : []
  })

  useEffect(() => {
    initDarkMode()
  }, [])

  const login = async (email, password) => {
    setLoading(true)
    await new Promise((r) => setTimeout(r, 800))

    const allUsers = [...MOCK_USERS, ...registeredUsers]
    const found = allUsers.find(
      (u) => u.email === email && u.password === password
    )

    setLoading(false)
    if (found) {
      setUser(found)
      setProfile(found.profile)
      return { success: true, profile: found.profile }
    }
    return { success: false, error: 'Email atau password salah.' }
  }

  const register = async (data) => {
    setLoading(true)
    await new Promise((r) => setTimeout(r, 800))

    const allUsers = [...MOCK_USERS, ...registeredUsers]
    const exists = allUsers.find((u) => u.email === data.email)
    if (exists) {
      setLoading(false)
      return { success: false, error: 'Email sudah terdaftar.' }
    }

    const newId = `intern-${Date.now()}`
    const internId = `MGG-2026-${String(allUsers.length + 1).padStart(3, '0')}`

    const newUser = {
      id: newId,
      email: data.email,
      password: data.password,
      profile: {
        id: newId,
        name: data.name,
        role: 'intern',
        unit: data.unit,
        area: data.area,
        intern_id: internId,
        institution: 'PT Angkasa Pura Indonesia',
        period_start: data.period_start,
        period_end: data.period_end,
        pic: data.pic,
        qr_code: null,
        avatar: null,
      },
    }

    const updated = [...registeredUsers, newUser]
    setRegisteredUsers(updated)
    localStorage.setItem('ipas-registered-users', JSON.stringify(updated))
    setLoading(false)
    return { success: true }
  }

  const logout = () => {
    storeLogout()
  }

  const getAllInterns = () => {
    const allUsers = [...MOCK_USERS, ...registeredUsers]
    return allUsers
      .filter((u) => u.profile.role === 'intern')
      .map((u) => u.profile)
  }

  const updateQrCode = (userId, qrCode) => {
    const allUsers = [...MOCK_USERS, ...registeredUsers]
    const found = allUsers.find((u) => u.id === userId)
    if (found) {
      found.profile.qr_code = qrCode
      if (user?.id === userId) {
        setProfile({ ...profile, qr_code: qrCode })
      }
    }
    // update in registeredUsers
    const updated = registeredUsers.map((u) =>
      u.id === userId ? { ...u, profile: { ...u.profile, qr_code: qrCode } } : u
    )
    setRegisteredUsers(updated)
    localStorage.setItem('ipas-registered-users', JSON.stringify(updated))
  }

  const findByQrCode = (qrCode) => {
    const allUsers = [...MOCK_USERS, ...registeredUsers]
    return allUsers.find((u) => u.profile.qr_code === qrCode)
  }

  // Import batch interns dari data sheet (dipanggil oleh admin)
  // data: array of { name, email, unit, area, period_start, period_end, pic, institution }
  const importInterns = (rows) => {
    const allUsers = [...MOCK_USERS, ...registeredUsers]
    const results = { added: 0, skipped: 0, errors: [] }

    const toAdd = []
    rows.forEach((row, idx) => {
      const lineNo = idx + 1
      if (!row.name || !row.email) {
        results.errors.push(`Baris ${lineNo}: nama dan email wajib diisi.`)
        results.skipped++
        return
      }
      const exists = [...allUsers, ...toAdd].find((u) => u.email === row.email)
      if (exists) {
        results.errors.push(`Baris ${lineNo}: email ${row.email} sudah terdaftar.`)
        results.skipped++
        return
      }
      const newId = `intern-${Date.now()}-${idx}`
      const internId = `MGG-2026-${String(allUsers.length + toAdd.length + 1).padStart(3, '0')}`
      // Password default: 6 digit terakhir intern_id atau "intern123"
      const defaultPassword = internId.slice(-6).replace('-', '') || 'intern123'
      toAdd.push({
        id: newId,
        email: row.email,
        password: defaultPassword,
        profile: {
          id: newId,
          name: row.name,
          role: 'intern',
          unit: row.unit || '',
          area: row.area || '',
          intern_id: internId,
          institution: row.institution || 'Sultan Syarif Kasim II Airport',
          period_start: row.period_start || '',
          period_end: row.period_end || '',
          pic: row.pic || '',
          qr_code: null,
          avatar: null,
          imported_password: defaultPassword, // ditampilkan sekali di UI
        },
      })
      results.added++
    })

    if (toAdd.length > 0) {
      const updated = [...registeredUsers, ...toAdd]
      setRegisteredUsers(updated)
      localStorage.setItem('ipas-registered-users', JSON.stringify(updated))
    }

    return { ...results, importedUsers: toAdd }
  }

  // Hapus intern dari registeredUsers (tidak bisa hapus MOCK_USERS)
  const deleteIntern = (userId) => {
    const updated = registeredUsers.filter((u) => u.id !== userId)
    setRegisteredUsers(updated)
    localStorage.setItem('ipas-registered-users', JSON.stringify(updated))
  }

  // Update data profil intern
  const updateIntern = (userId, updatedProfile) => {
    // Cek apakah ada di MOCK_USERS — kalau ada, update langsung di state
    const isMock = MOCK_USERS.find((u) => u.id === userId)
    if (isMock) {
      Object.assign(isMock.profile, updatedProfile)
      if (user?.id === userId) setProfile({ ...profile, ...updatedProfile })
      return
    }
    const updated = registeredUsers.map((u) =>
      u.id === userId ? { ...u, profile: { ...u.profile, ...updatedProfile } } : u
    )
    setRegisteredUsers(updated)
    localStorage.setItem('ipas-registered-users', JSON.stringify(updated))
    if (user?.id === userId) setProfile({ ...profile, ...updatedProfile })
  }

  return (
    <AuthContext.Provider value={{
      user, profile, loading,
      login, register, logout,
      getAllInterns, updateQrCode, findByQrCode,
      importInterns, deleteIntern, updateIntern,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
