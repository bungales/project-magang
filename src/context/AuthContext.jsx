import { createContext, useContext, useEffect, useState } from 'react'
import { useAuthStore } from '../store/useAuthStore'

const AuthContext = createContext(null)

// Mock users for demo (frontend only)
const MOCK_USERS = [
  {
    id: 'admin-001',
    email: 'admin@ipas.id',
    password: 'admin123',
    profile: {
      id: 'admin-001',
      name: 'Supervisor SDM',
      role: 'admin',
      unit: 'SDM & Umum',
      area: 'Gedung Administrasi',
      intern_id: 'ADM-001',
      institution: 'PT Angkasa Pura Indonesia',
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
      institution: 'PT Angkasa Pura Indonesia',
      period_start: '2026-07-01',
      period_end: '2026-09-30',
      pic: 'Pak Rudi',
      qr_code: 'MGG-2026-001-QR',
      avatar: null,
    },
  },
  {
    id: 'pic-001',
    email: 'pic@ipas.id',
    password: 'pic123',
    profile: {
      id: 'pic-001',
      name: 'Rudi Hartono',
      role: 'pic',
      unit: 'IT & Teknologi',
      area: 'Terminal 2',
      intern_id: 'PIC-001',
      institution: 'PT Angkasa Pura Indonesia',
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

  return (
    <AuthContext.Provider value={{
      user, profile, loading,
      login, register, logout,
      getAllInterns, updateQrCode, findByQrCode,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
