import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../store/useAuthStore'

const AuthContext = createContext(null)

// Penyimpanan lokal untuk daftar institusi & status blacklist
// agar tidak memicu error 404 karena tabel 'institusi' tidak ada di DB
const INSTITUTIONS_STORAGE_KEY = 'gags_institutions_registry'

const readStoredInstitutions = () => {
  try {
    const raw = localStorage.getItem(INSTITUTIONS_STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

const writeStoredInstitutions = (list) => {
  try {
    localStorage.setItem(INSTITUTIONS_STORAGE_KEY, JSON.stringify(list))
  } catch (err) {
    console.error('Gagal menyimpan data institusi lokal:', err)
  }
}

// Helper generate token QR unik otomatis
const generateQrToken = (seed = 0) => {
  const timePart = Date.now().toString(36).slice(-4).toUpperCase()
  const randPart = Math.random().toString(36).substring(2, 6).toUpperCase()
  const indexPart = String(seed + 1).padStart(2, '0')
  return `PST-${timePart}${indexPart}-${randPart}`
}

export function AuthProvider({ children }) {
  const {
    user,
    profile,
    setUser,
    setProfile,
    logout: storeLogout,
    initDarkMode,
  } = useAuthStore()

  const [loading, setLoading] = useState(true)
  const [institutions, setInstitutions] = useState(() =>
    readStoredInstitutions()
  )

  // =========================================================
  // MAPPING DATA DATABASE KE FORMAT PROFILE FRONTEND
  // =========================================================

  const mapInternProfile = (row) => ({
    id: row.id,
    name: row.nama || '',
    role: 'intern',

    // Unit diambil dari relasi tabel unit
    unit: row.unit?.nama_unit || '',

    // Kolom area dan pic belum tersedia di database
    area: '',
    pic: '',

    // Menggunakan ID peserta sebagai identitas
    intern_id: `PST-${String(row.id).padStart(3, '0')}`,

    institution: row.institusi || '',
    institution_name: row.institusi || '',

    period_start: row.tgl_mulai || '',
    period_end: row.tgl_selesai || '',

    qr_code: row.qr_token || null,
    avatar: row.foto_wajah || null,

    nomor_surat: row.nomor_surat || '',
    jurusan: row.jurusan || '',
    tempat_lahir: row.tempat_lahir || '',
    tanggal_lahir: row.tanggal_lahir || '',
    no_telp: row.no_telp || '',
    no_sertifikat: row.no_sertifikat || '',
    tgl_sertifikat: row.tgl_sertifikat || '',
    keterangan: row.keterangan || '',
    catatan: row.catatan || '',
    aktif: row.aktif,
  })

  // =========================================================
  // MAPPING ADMIN
  // =========================================================

  const loadAdminProfile = async (authUser) => {
    if (!authUser) return null

    const { data, error } = await supabase
      .from('admin')
      .select('*')
      .eq('auth_user_id', authUser.id)
      .maybeSingle()

    if (error) throw error

    if (!data) {
      throw new Error(
        'Akun berhasil login, tetapi belum terdaftar sebagai admin.'
      )
    }

    return {
      id: data.id,
      name: data.nama || authUser.email || 'Admin',
      email: authUser.email,
      username: data.username,
      role: 'admin',
      unit: '',
      area: '',
      intern_id: `ADM-${data.id}`,
      institution: '',
      institution_name: '',
      period_start: '',
      period_end: '',
      pic: null,
      qr_code: null,
      avatar: null,
    }
  }

  // =========================================================
  // MANAJEMEN INSTITUSI (SINKRONISASI KOLOM PESERTA & LOCALSTORAGE)
  // =========================================================

  const refreshInstitutions = async () => {
    const stored = readStoredInstitutions()
    const mapByKey = new Map()

    stored.forEach((item) => {
      if (item?.name) {
        mapByKey.set(item.name.trim().toLowerCase(), item)
      }
    })

    // Ambil nama institusi unik dari kolom 'institusi' di tabel 'peserta'
    const { data, error } = await supabase
      .from('peserta')
      .select('institusi')
      .not('institusi', 'is', null)

    if (!error && Array.isArray(data)) {
      data.forEach((row) => {
        const rawName = row.institusi?.trim()
        if (!rawName) return

        const key = rawName.toLowerCase()
        if (!mapByKey.has(key)) {
          mapByKey.set(key, {
            id: key,
            nama: rawName,
            name: rawName,
            status: 'aktif',
            rejection_count: 0,
            blacklisted_at: null,
            blacklist_reason: null,
          })
        }
      })
    }

    const merged = Array.from(mapByKey.values()).sort((a, b) =>
      (a.name || '').localeCompare(b.name || '')
    )

    writeStoredInstitutions(merged)
    setInstitutions(merged)
    return merged
  }

  const getInstitutions = async () => {
    return await refreshInstitutions()
  }

  const findOrCreateInstitution = async (
    name,
    createIfMissing = true
  ) => {
    const trimmed = name?.trim()
    if (!trimmed) return null

    const currentList = readStoredInstitutions()
    const key = trimmed.toLowerCase()
    const found = currentList.find(
      (item) => item.name?.trim().toLowerCase() === key
    )

    if (found) {
      return { ...found, nama: found.name }
    }

    if (!createIfMissing) return null

    const newItem = {
      id: key,
      nama: trimmed,
      name: trimmed,
      status: 'aktif',
      rejection_count: 0,
      blacklisted_at: null,
      blacklist_reason: null,
    }

    const updated = [...currentList, newItem].sort((a, b) =>
      a.name.localeCompare(b.name)
    )

    writeStoredInstitutions(updated)
    setInstitutions(updated)

    return newItem
  }

  const isBlacklisted = (institutionName) => {
    if (!institutionName) return false

    const inst = institutions.find(
      (item) =>
        item.name?.toLowerCase() === institutionName.trim().toLowerCase()
    )

    return inst?.status === 'blacklist'
  }

  const triggerBlacklist = async (
    institutionName,
    reason = 'Akumulasi penolakan absensi > 3 kali'
  ) => {
    if (!institutionName?.trim()) {
      return { triggered: false, institution: null }
    }

    const name = institutionName.trim()
    const key = name.toLowerCase()
    const now = new Date().toISOString()
    const currentList = readStoredInstitutions()
    const idx = currentList.findIndex(
      (item) => item.name?.trim().toLowerCase() === key
    )

    // Institusi belum terdaftar
    if (idx === -1) {
      const created = {
        id: key,
        nama: name,
        name,
        status: 'blacklist',
        rejection_count: 1,
        blacklisted_at: now,
        blacklist_reason: reason,
      }

      const updated = [...currentList, created].sort((a, b) =>
        a.name.localeCompare(b.name)
      )

      writeStoredInstitutions(updated)
      setInstitutions(updated)

      return {
        triggered: true,
        institution: created,
      }
    }

    const existing = currentList[idx]
    const alreadyBlacklisted = existing.status === 'blacklist'

    const updatedItem = {
      ...existing,
      nama: existing.name,
      status: 'blacklist',
      rejection_count: (existing.rejection_count || 0) + 1,
      blacklisted_at: existing.blacklisted_at || now,
      blacklist_reason: reason,
    }

    const updatedList = [...currentList]
    updatedList[idx] = updatedItem

    writeStoredInstitutions(updatedList)
    setInstitutions(updatedList)

    return {
      triggered: !alreadyBlacklisted,
      institution: updatedItem,
    }
  }

  const revokeBlacklist = async (institutionName) => {
    if (!institutionName?.trim()) {
      return { success: false }
    }

    const key = institutionName.trim().toLowerCase()
    const currentList = readStoredInstitutions()
    const idx = currentList.findIndex(
      (item) => item.name?.trim().toLowerCase() === key
    )

    if (idx === -1) return { success: false }

    const updatedList = [...currentList]
    updatedList[idx] = {
      ...updatedList[idx],
      status: 'aktif',
      blacklisted_at: null,
      blacklist_reason: null,
    }

    writeStoredInstitutions(updatedList)
    setInstitutions(updatedList)

    return { success: true }
  }

  // =========================================================
  // AUTHENTICATION ADMIN
  // =========================================================

  const login = async (email, password) => {
    setLoading(true)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) throw error

      const adminProfile = await loadAdminProfile(data.user)

      setUser(data.user)
      setProfile(adminProfile)

      // Muat daftar institusi secara aman tanpa menggagalkan login
      await refreshInstitutions().catch((err) =>
        console.warn('Gagal menyinkronkan daftar institusi:', err)
      )

      return {
        success: true,
        profile: adminProfile,
      }
    } catch (error) {
      await supabase.auth.signOut()

      setUser(null)
      setProfile(null)

      return {
        success: false,
        error: error.message || 'Email atau password salah.',
      }
    } finally {
      setLoading(false)
    }
  }

  // Peserta tidak memiliki akun login.
  // Fungsi ini dipertahankan agar pemanggil lama tidak error.
  const register = async () => {
    return {
      success: false,
      error: 'Pendaftaran akun peserta tidak tersedia. Silakan hubungi admin.',
    }
  }

  const logout = async () => {
    setLoading(true)

    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    } finally {
      storeLogout()
      setLoading(false)
    }
  }

  // =========================================================
  // SESSION SUPABASE
  // =========================================================

  useEffect(() => {
    let mounted = true

    initDarkMode()

    const initializeAuth = async () => {
      try {
        const { data, error } = await supabase.auth.getSession()

        if (error) throw error

        const authUser = data.session?.user

        if (authUser) {
          const adminProfile = await loadAdminProfile(authUser)

          if (!mounted) return

          setUser(authUser)
          setProfile(adminProfile)

          await refreshInstitutions().catch((err) =>
            console.warn('Gagal menyinkronkan daftar institusi:', err)
          )
        } else {
          storeLogout()
        }
      } catch (error) {
        console.error('Gagal memulihkan sesi:', error)
        await supabase.auth.signOut()

        if (mounted) {
          storeLogout()
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    initializeAuth()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        storeLogout()
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // =========================================================
  // DATA PESERTA
  // =========================================================

  const getAllInterns = async () => {
    const { data, error } = await supabase
      .from('peserta')
      .select(`
        *,
        unit (
          nama_unit
        )
      `)
      .eq('aktif', true)
      .order('nama', { ascending: true })

    if (error) throw error

    return (data || []).map(mapInternProfile)
  }

  // =========================================================
  // QR CODE
  // =========================================================

  const updateQrCode = async (userId, qrCode) => {
    const id = Number(userId)

    if (!Number.isInteger(id)) {
      throw new Error('ID peserta tidak valid.')
    }

    const tokenToSave = qrCode?.trim() || generateQrToken(id)

    const { error } = await supabase
      .from('peserta')
      .update({ qr_token: tokenToSave })
      .eq('id', id)

    if (error) throw error

    if (profile?.id === id) {
      setProfile({ ...profile, qr_code: tokenToSave })
    }

    return { success: true, qr_code: tokenToSave }
  }

  // Generate QR otomatis untuk semua peserta aktif yang belum punya qr_token
  const autoGenerateMissingQrCodes = async () => {
    const { data: missingList, error } = await supabase
      .from('peserta')
      .select('id')
      .eq('aktif', true)
      .is('qr_token', null)

    if (error) throw error
    if (!missingList || missingList.length === 0) {
      return { generated: 0 }
    }

    let generated = 0
    for (let i = 0; i < missingList.length; i++) {
      const intern = missingList[i]
      const newToken = `PST-${String(intern.id).padStart(3, '0')}-${Math.random()
        .toString(36)
        .substring(2, 5)
        .toUpperCase()}`

      const { error: updErr } = await supabase
        .from('peserta')
        .update({ qr_token: newToken })
        .eq('id', intern.id)

      if (!updErr) generated++
    }

    return { generated }
  }

  const findByQrCode = async (qrCode) => {
    const { data, error } = await supabase
      .from('peserta')
      .select(`
        *,
        unit (
          nama_unit
        )
      `)
      .eq('qr_token', qrCode)
      .eq('aktif', true)
      .maybeSingle()

    if (error) {
      console.error('ERROR FIND BY QR CODE:', {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      })

      throw error
    }

    if (!data) return null

    return {
      id: data.id,
      profile: mapInternProfile(data),
    }
  }

  // =========================================================
  // IMPORT PESERTA DARI EXCEL (OTOMATIS GENERATE QR TOKEN)
  // =========================================================

  const importInterns = async (rows) => {
    const results = {
      added: 0,
      skipped: 0,
      errors: [],
      importedUsers: [],
    }

    for (let idx = 0; idx < rows.length; idx++) {
      const row = rows[idx]
      const lineNo = idx + 1

      try {
        if (!row.name?.trim()) {
          results.errors.push(`Baris ${lineNo}: nama wajib diisi.`)
          results.skipped++
          continue
        }

        // Cari ID unit berdasarkan nama unit
        let unitId = null

        if (row.unit?.trim()) {
          const { data: unit, error: unitError } = await supabase
            .from('unit')
            .select('id')
            .ilike('nama_unit', row.unit.trim())
            .maybeSingle()

          if (unitError) throw unitError

          if (!unit) {
            results.errors.push(
              `Baris ${lineNo}: unit "${row.unit}" tidak ditemukan.`
            )
            results.skipped++
            continue
          }

          unitId = unit.id
        }

        const institutionName =
          row.institution || row.institution_name || ''

        if (institutionName.trim()) {
          await findOrCreateInstitution(institutionName)
        }

        // Otomatis membuatkan qr_token unik jika tidak disertakan di Excel
        const autoQrToken = row.qr_code?.trim() || generateQrToken(idx)

        const payload = {
          nama: row.name.trim(),
          institusi: institutionName.trim() || null,
          nomor_surat: row.nomor_surat || null,
          jurusan: row.jurusan || null,
          tempat_lahir: row.tempat_lahir || null,
          tanggal_lahir: row.tanggal_lahir || null,
          no_telp: row.no_telp || null,
          tgl_mulai: row.period_start || null,
          tgl_selesai: row.period_end || null,
          unit_id: unitId,
          no_sertifikat: row.no_sertifikat || null,
          tgl_sertifikat: row.tgl_sertifikat || null,
          keterangan: row.keterangan || null,
          catatan: row.catatan || null,
          foto_wajah: row.avatar || null,
          qr_token: autoQrToken,
          aktif: true,
          created_by: profile?.id || null,
        }

        const { data, error } = await supabase
          .from('peserta')
          .insert(payload)
          .select(`
            *,
            unit (
              nama_unit
            )
          `)
          .single()

        if (error) throw error

        results.added++
        results.importedUsers.push({
          id: data.id,
          profile: mapInternProfile(data),
        })
      } catch (error) {
        results.errors.push(`Baris ${lineNo}: ${error.message}`)
        results.skipped++
      }
    }

    return results
  }

  // =========================================================
  // HAPUS PESERTA
  // =========================================================

  const deleteIntern = async (userId) => {
    const id = Number(userId)

    if (!Number.isInteger(id)) {
      throw new Error('ID peserta tidak valid.')
    }

    // Soft delete agar riwayat absensi tidak terputus
    const { error } = await supabase
      .from('peserta')
      .update({ aktif: false })
      .eq('id', id)

    if (error) throw error

    return { success: true }
  }

  // =========================================================
  // UPDATE PESERTA
  // =========================================================

  const updateIntern = async (userId, updatedProfile) => {
    const id = Number(userId)

    if (!Number.isInteger(id)) {
      throw new Error('ID peserta tidak valid.')
    }

    const payload = {}

    const fieldMap = {
      name: 'nama',
      institution: 'institusi',
      period_start: 'tgl_mulai',
      period_end: 'tgl_selesai',
      nomor_surat: 'nomor_surat',
      jurusan: 'jurusan',
      tempat_lahir: 'tempat_lahir',
      tanggal_lahir: 'tanggal_lahir',
      no_telp: 'no_telp',
      no_sertifikat: 'no_sertifikat',
      tgl_sertifikat: 'tgl_sertifikat',
      keterangan: 'keterangan',
      catatan: 'catatan',
      avatar: 'foto_wajah',
      qr_code: 'qr_token',
      aktif: 'aktif',
    }

    Object.entries(fieldMap).forEach(([frontendKey, dbKey]) => {
      if (updatedProfile[frontendKey] !== undefined) {
        payload[dbKey] = updatedProfile[frontendKey]
      }
    })

    if (updatedProfile.unit !== undefined) {
      if (!updatedProfile.unit) {
        payload.unit_id = null
      } else {
        const { data: unit, error: unitError } = await supabase
          .from('unit')
          .select('id')
          .ilike('nama_unit', updatedProfile.unit.trim())
          .maybeSingle()

        if (unitError) throw unitError

        if (!unit) {
          throw new Error('Unit tidak ditemukan.')
        }

        payload.unit_id = unit.id
      }
    }

    if (Object.keys(payload).length === 0) {
      return { success: true }
    }

    const { data, error } = await supabase
      .from('peserta')
      .update(payload)
      .eq('id', id)
      .select(`
        *,
        unit (
          nama_unit
        )
      `)
      .single()

    if (error) throw error

    if (profile?.id === id) {
      setProfile({
        ...profile,
        ...mapInternProfile(data),
      })
    }

    return {
      success: true,
      profile: mapInternProfile(data),
    }
  }

  // =========================================================
  // CONTEXT PROVIDER
  // =========================================================

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,

        login,
        register,
        logout,

        getAllInterns,
        updateQrCode,
        autoGenerateMissingQrCodes,
        findByQrCode,

        importInterns,
        deleteIntern,
        updateIntern,

        getInstitutions,
        refreshInstitutions,
        findOrCreateInstitution,
        isBlacklisted,
        triggerBlacklist,
        revokeBlacklist,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)