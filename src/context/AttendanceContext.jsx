import { createContext, useContext, useState } from 'react'
import { getTodayString, getJakartaTime } from '../lib/utils'

const AttendanceContext = createContext(null)

const STORAGE_KEY = 'ipas-attendance-data'
const REJECTION_LOG_KEY = 'ipas-rejection-log'

export function AttendanceProvider({ children }) {
  const [attendances, setAttendances] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : []
  })

  const [rejectionLog, setRejectionLog] = useState(() => {
    const saved = localStorage.getItem(REJECTION_LOG_KEY)
    return saved ? JSON.parse(saved) : []
  })

  const save = (data) => {
    setAttendances(data)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }

  const saveRejectionLog = (data) => {
    setRejectionLog(data)
    localStorage.setItem(REJECTION_LOG_KEY, JSON.stringify(data))
  }

  const getTodayRecord = (userId) => {
    const today = getTodayString()
    return attendances.find((a) => a.user_id === userId && a.date === today) || null
  }

  const clockIn = ({ user, profile, shift, method, reason, reason_detail, input_by, clock_in_photo }) => {
    const now = getJakartaTime()
    const today = getTodayString()
    const existing = getTodayRecord(profile.id)
    if (existing && existing.clock_in) return { success: false, error: 'Anda sudah Clock In hari ini.' }

    const record = {
      id: `ATT-${Date.now()}`,
      user_id: profile.id,
      user_name: profile.name,
      unit: profile.unit,
      area: profile.area,
      institution_name: profile.institution_name || profile.institution || '',
      date: today,
      shift,
      clock_in: now.toISOString(),
      clock_out: null,
      method,
      clock_in_status: reason ? 'late' : 'ontime',
      clock_out_status: null,
      late_reason: reason || null,
      late_reason_detail: reason_detail || null,
      early_leave_reason: null,
      early_leave_detail: null,
      verification_status: 'pending',
      rejection_notes: null,
      verified_by: null,
      verified_at: null,
      input_by: input_by || profile.name,
      clock_in_photo: clock_in_photo || null,
      attendance_type: 'hadir',
      created_at: now.toISOString(),
    }

    const updated = [record, ...attendances]
    save(updated)
    return { success: true, record }
  }

  const clockOut = ({ userId, shift, reason, reason_detail, status }) => {
    const now = getJakartaTime()
    const today = getTodayString()
    const record = getTodayRecord(userId)

    if (!record) return { success: false, error: 'Anda belum Clock In hari ini.' }
    if (record.clock_out) return { success: false, error: 'Anda sudah Clock Out hari ini.' }

    const updated = attendances.map((a) => {
      if (a.id === record.id) {
        return {
          ...a,
          clock_out: now.toISOString(),
          clock_out_status: status,
          early_leave_reason: reason || null,
          early_leave_detail: reason_detail || null,
        }
      }
      return a
    })

    save(updated)
    return { success: true, record: updated.find((a) => a.id === record.id) }
  }

  /**
   * Hitung total penolakan seorang intern.
   * Dihitung dari semua record attendance dengan status 'rejected'.
   */
  const countRejections = (userId) => {
    return attendances.filter(
      (a) => a.user_id === userId && a.verification_status === 'rejected'
    ).length
  }

  /**
   * Verifikasi absensi — menggantikan updateVerification().
   *
   * @param {string} id - ID record attendance
   * @param {'approved'|'rejected'} action
   * @param {string} notes - Wajib diisi jika action === 'rejected'
   * @param {string} adminName - Nama admin GAGS yang melakukan verifikasi
   * @param {Function} triggerBlacklistFn - Fungsi dari AuthContext
   * @returns {{ success: boolean, error?: string, blacklistTriggered?: boolean, blacklistInstitution?: string }}
   */
  const verifyAttendance = (id, action, notes, adminName, triggerBlacklistFn) => {
    // ── Validasi catatan wajib saat menolak ──────────────────
    if (action === 'rejected') {
      if (!notes || notes.trim() === '') {
        return {
          success: false,
          error: 'Catatan penolakan wajib diisi sebelum menyimpan.',
        }
      }
    }

    const now = new Date().toISOString()

    // Update record attendance
    const updated = attendances.map((a) =>
      a.id === id
        ? {
            ...a,
            verification_status: action,
            rejection_notes: action === 'rejected' ? notes.trim() : null,
            verified_by: adminName || 'Admin',
            verified_at: now,
          }
        : a
    )
    save(updated)

    // Jika disetujui, selesai di sini
    if (action === 'approved') {
      return { success: true }
    }

    // ── Proses lanjutan untuk penolakan ─────────────────────
    const record = updated.find((a) => a.id === id)
    if (!record) return { success: true }

    // Simpan ke rejection log
    const totalRejections = countRejections(record.user_id) // sudah +1 karena updated
    const logEntry = {
      id: `LOG-${Date.now()}`,
      attendance_id: id,
      intern_id: record.user_id,
      intern_name: record.user_name,
      institution_name: record.institution_name || '',
      rejection_notes: notes.trim(),
      rejected_by: adminName || 'Admin',
      rejected_at: now,
      total_rejections_at_time: totalRejections,
      triggered_blacklist: false,
    }

    // ── Cek threshold blacklist (> 3 penolakan) ─────────────
    let blacklistTriggered = false
    let blacklistInstitution = null

    if (totalRejections > 3 && record.institution_name && triggerBlacklistFn) {
      const result = triggerBlacklistFn(
        record.institution_name,
        `Akumulasi penolakan absensi > 3 kali (intern: ${record.user_name})`
      )
      if (result.triggered) {
        logEntry.triggered_blacklist = true
        blacklistTriggered = true
        blacklistInstitution = record.institution_name
      }
    }

    saveRejectionLog([logEntry, ...rejectionLog])

    return {
      success: true,
      blacklistTriggered,
      blacklistInstitution,
      totalRejections,
    }
  }

  // Fungsi lama dipertahankan untuk kompatibilitas (tidak wajib catatan)
  const updateVerification = (id, status) => {
    const updated = attendances.map((a) =>
      a.id === id ? { ...a, verification_status: status } : a
    )
    save(updated)
  }

  const deleteRecord = (id) => {
    const updated = attendances.filter((a) => a.id !== id)
    save(updated)
  }

  const getFilteredAttendances = ({ name, unit, date, shift, status }) => {
    return attendances.filter((a) => {
      if (name && !a.user_name.toLowerCase().includes(name.toLowerCase())) return false
      if (unit && a.unit !== unit) return false
      if (date && a.date !== date) return false
      if (shift && a.shift !== shift) return false
      if (status && a.verification_status !== status) return false
      return true
    })
  }

  const getStats = () => {
    const today = getTodayString()
    const todayData = attendances.filter((a) => a.date === today)
    return {
      total: attendances.length,
      today: todayData.length,
      ontime: todayData.filter((a) => a.clock_in_status === 'ontime').length,
      late: todayData.filter((a) => a.clock_in_status === 'late').length,
      overtime: todayData.filter((a) => a.clock_out_status === 'overtime').length,
      pending: attendances.filter((a) => a.verification_status === 'pending').length,
    }
  }

  return (
    <AttendanceContext.Provider value={{
      attendances,
      rejectionLog,
      getTodayRecord,
      clockIn,
      clockOut,
      countRejections,
      verifyAttendance,
      updateVerification,
      deleteRecord,
      getFilteredAttendances,
      getStats,
    }}>
      {children}
    </AttendanceContext.Provider>
  )
}

export const useAttendance = () => useContext(AttendanceContext)
