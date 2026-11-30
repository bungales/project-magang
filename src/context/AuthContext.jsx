import { createContext, useContext, useEffect, useState } from 'react'
import { useAuthStore } from '../store/useAuthStore'

const AuthContext = createContext(null)

// ── Kunci localStorage ────────────────────────────────────────
const INSTITUTIONS_KEY = 'ipas-institutions'

// Mock users — hanya untuk keperluan development/testing internal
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
      institution_name: 'Sultan Syarif Kasim II Airport',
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
      institution_name: 'Universitas Riau',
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
      institution_name: 'Sultan Syarif Kasim II Airport',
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

  // ── State master institusi / blacklist ───────────────────
  const [institutions, setInstitutions] = useState(() => {
    const saved = localStorage.getItem(INSTITUTIONS_KEY)
    return saved ? JSON.parse(saved) : []
  })

  const saveInstitutions = (data) => {
    setInstitutions(data)
    localStorage.setItem(INSTITUTIONS_KEY, JSON.stringify(data))
  }

  useEffect(() => {
    initDarkMode()
  }, [])

  // ── Auth ─────────────────────────────────────────────────
  const login = async (email, password) => {
    setLoading(true)
    await new Promise((r) => setTimeout(r, 800))

    const allUsers = [...MOCK_USERS, ...registeredUsers]
    const found = allUsers.find((u) => u.email === email && u.password === password)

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
        institution: data.institution || data.institution_name || '',
        institution_name: data.institution_name || data.institution || '',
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

  // ── Intern helpers ────────────────────────────────────────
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
      if (user?.id === userId) setProfile({ ...profile, qr_code: qrCode })
    }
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

  // ── Import batch dari CSV/Excel (dipanggil admin GAGS) ───
  const importInterns = (rows) => {
    const allUsers = [...MOCK_USERS, ...registeredUsers]
    const results = { added: 0, skipped: 0, errors: [] }

    const toAdd = []
    const newInstitutionNames = new Set()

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
      const defaultPassword = internId.slice(-6).replace('-', '') || 'intern123'
      const institutionName = row.institution || ''
      if (institutionName) newInstitutionNames.add(institutionName)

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
          institution: institutionName,
          institution_name: institutionName,
          period_start: row.period_start || '',
          period_end: row.period_end || '',
          pic: row.pic || '',
          qr_code: null,
          avatar: null,
          imported_password: defaultPassword,
        },
      })
      results.added++
    })

    if (toAdd.length > 0) {
      const updated = [...registeredUsers, ...toAdd]
      setRegisteredUsers(updated)
      localStorage.setItem('ipas-registered-users', JSON.stringify(updated))
    }

    // Daftarkan nama institusi baru ke tabel master
    if (newInstitutionNames.size > 0) {
      const current = [...institutions]
      let changed = false
      newInstitutionNames.forEach((name) => {
        if (!current.find((i) => i.name === name)) {
          current.push({
            id: `inst-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name,
            status: 'aktif',
            rejection_count: 0,
            blacklisted_at: null,
            blacklist_reason: null,
            created_at: new Date().toISOString(),
          })
          changed = true
        }
      })
      if (changed) saveInstitutions(current)
    }

    return { ...results, importedUsers: toAdd }
  }

  const deleteIntern = (userId) => {
    const updated = registeredUsers.filter((u) => u.id !== userId)
    setRegisteredUsers(updated)
    localStorage.setItem('ipas-registered-users', JSON.stringify(updated))
  }

  const updateIntern = (userId, updatedProfile) => {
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

  // ── Manajemen Institusi / Blacklist ──────────────────────

  /** Ambil semua institusi dari state master */
  const getInstitutions = () => institutions

  /**
   * Cari institusi berdasarkan nama (case-insensitive).
   * Jika tidak ada dan createIfMissing=true, buat baru dengan status 'aktif'.
   */
  const findOrCreateInstitution = (name, createIfMissing = true) => {
    const trimmed = name.trim()
    const found = institutions.find(
      (i) => i.name.toLowerCase() === trimmed.toLowerCase()
    )
    if (found) return found
    if (!createIfMissing) return null

    const newInst = {
      id: `inst-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: trimmed,
      status: 'aktif',
      rejection_count: 0,
      blacklisted_at: null,
      blacklist_reason: null,
      created_at: new Date().toISOString(),
    }
    saveInstitutions([...institutions, newInst])
    return newInst
  }

  /** Cek apakah sebuah institusi sedang berstatus blacklist */
  const isBlacklisted = (institutionName) => {
    if (!institutionName) return false
    const inst = institutions.find(
      (i) => i.name.toLowerCase() === institutionName.trim().toLowerCase()
    )
    return inst?.status === 'blacklist'
  }

  /**
   * Picu blacklist pada institusi tertentu.
   * Dipanggil otomatis dari AttendanceContext saat penolakan ke-4+.
   * @returns {{ triggered: boolean, institution: object|null }}
   */
  const triggerBlacklist = (institutionName, reason = 'Akumulasi penolakan absensi > 3 kali') => {
    if (!institutionName) return { triggered: false, institution: null }

    const current = [...institutions]
    const idx = current.findIndex(
      (i) => i.name.toLowerCase() === institutionName.trim().toLowerCase()
    )

    if (idx === -1) {
      // Belum ada di master — buat baru langsung blacklist
      const newInst = {
        id: `inst-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: institutionName.trim(),
        status: 'blacklist',
        rejection_count: 1,
        blacklisted_at: new Date().toISOString(),
        blacklist_reason: reason,
        created_at: new Date().toISOString(),
      }
      saveInstitutions([...current, newInst])
      return { triggered: true, institution: newInst }
    }

    if (current[idx].status === 'blacklist') {
      // Sudah blacklist — update counter saja
      current[idx] = {
        ...current[idx],
        rejection_count: (current[idx].rejection_count || 0) + 1,
      }
      saveInstitutions(current)
      return { triggered: false, institution: current[idx] }
    }

    // Belum blacklist — blacklist sekarang
    current[idx] = {
      ...current[idx],
      status: 'blacklist',
      rejection_count: (current[idx].rejection_count || 0) + 1,
      blacklisted_at: new Date().toISOString(),
      blacklist_reason: reason,
    }
    saveInstitutions(current)
    return { triggered: true, institution: current[idx] }
  }

  /**
   * Cabut blacklist secara manual oleh admin.
   * @returns {{ success: boolean }}
   */
  const revokeBlacklist = (institutionName) => {
    const current = [...institutions]
    const idx = current.findIndex(
      (i) => i.name.toLowerCase() === institutionName.trim().toLowerCase()
    )
    if (idx === -1) return { success: false }

    current[idx] = {
      ...current[idx],
      status: 'aktif',
      blacklisted_at: null,
      blacklist_reason: null,
    }
    saveInstitutions(current)
    return { success: true }
  }

  return (
    <AuthContext.Provider value={{
      user, profile, loading,
      login, register, logout,
      getAllInterns, updateQrCode, findByQrCode,
      importInterns, deleteIntern, updateIntern,
      // Institusi
      getInstitutions, findOrCreateInstitution,
      isBlacklisted, triggerBlacklist, revokeBlacklist,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
