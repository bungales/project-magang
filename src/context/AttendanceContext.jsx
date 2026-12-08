import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { getTodayString, getJakartaTime } from '../lib/utils'

const AttendanceContext = createContext(null)

// Hapus sisa data dummy lokal agar tidak tercampur dengan data Supabase
const LEGACY_KEYS = ['ipas-attendance-data', 'ipas-rejection-log']

// Konversi waktu lokal Jakarta ke format timestamp without time zone ('YYYY-MM-DD HH:mm:ss')
const toDbTimestamp = (dateObj = getJakartaTime()) => {
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(dateObj)

  const get = (type) => parts.find((p) => p.type === type)?.value || '00'
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}:${get('second')}`
}

// Pastikan string timestamp dari DB (tanpa zona waktu) dibaca sebagai WIB (+07:00)
const fromDbTimestamp = (ts) => {
  if (!ts) return null
  const str = String(ts).trim().replace(' ', 'T')
  if (str.endsWith('Z') || /[+-]\d{2}:\d{2}$/.test(str)) return str
  return `${str}+07:00`
}

// Upload foto base64 ke Supabase Storage ('absensi' -> fallback 'foto-absensi' -> fallback dataUrl)
const uploadAttendancePhoto = async (dataUrl, pesertaId, tag = 'in') => {
  if (!dataUrl || !dataUrl.startsWith('data:')) return dataUrl || null

  try {
    const res = await fetch(dataUrl)
    const blob = await res.blob()
    const filePath = `${pesertaId}/${getTodayString()}_${tag}_${Date.now()}.jpg`

    // Coba bucket 'absensi'
    const { error: err1 } = await supabase.storage
      .from('absensi')
      .upload(filePath, blob, { contentType: 'image/jpeg', upsert: true })

    if (!err1) {
      const { data: pub1 } = supabase.storage.from('absensi').getPublicUrl(filePath)
      if (pub1?.publicUrl) return pub1.publicUrl
    }

    // Fallback ke bucket 'foto-absensi'
    const { error: err2 } = await supabase.storage
      .from('foto-absensi')
      .upload(filePath, blob, { contentType: 'image/jpeg', upsert: true })

    if (!err2) {
      const { data: pub2 } = supabase.storage.from('foto-absensi').getPublicUrl(filePath)
      if (pub2?.publicUrl) return pub2.publicUrl
    }

    console.warn('Storage upload gagal, menyimpan dataUrl langsung:', err1?.message || err2?.message)
    return dataUrl
  } catch (err) {
    console.warn('Gagal memproses foto absensi, menggunakan dataUrl:', err)
    return dataUrl
  }
}

export function AttendanceProvider({ children }) {
  const [attendances, setAttendances] = useState([])
  const [shifts, setShifts] = useState([])
  const [loading, setLoading] = useState(true)

  // Mapping baris tabel absensi + relasi ke format yang dipakai UI
  const mapAttendanceRow = useCallback((row) => {
    const peserta = row.peserta || {}
    const unitObj = peserta.unit || {}
    const shiftObj = row.shift || {}
    const alasanList = Array.isArray(row.alasan) ? row.alasan : []

    const lateAlasan = alasanList.find((a) => a.jenis === 'terlambat')
    const earlyAlasan = alasanList.find((a) => a.jenis === 'pulang_awal')
    const primaryAlasan = lateAlasan || earlyAlasan || alasanList[0] || null

    const clockInIso = fromDbTimestamp(row.clock_in)
    const clockOutIso = fromDbTimestamp(row.clock_out)

    let verificationStatus = 'pending'
    if (primaryAlasan?.status === 'rejected' || row.status_hadir === 'rejected') {
      verificationStatus = 'rejected'
    } else if (
      primaryAlasan?.status === 'approved' ||
      row.status_hadir === 'approved' ||
      row.status_hadir === 'hadir'
    ) {
      verificationStatus = 'approved'
    }

    const rawType = (row.status_hadir || 'hadir').toLowerCase()
    const attendanceType = ['hadir', 'sakit', 'izin', 'alpha'].includes(rawType)
      ? rawType
      : 'hadir'

    return {
      id: row.id,
      user_id: row.peserta_id,
      user_name: peserta.nama || `Peserta #${row.peserta_id}`,
      unit: unitObj.nama_unit || '',
      area: '',
      institution_name: peserta.institusi || '',
      date: row.tanggal || '',
      shift: shiftObj.kode || String(row.shift_id || ''),
      shift_id: row.shift_id,
      shift_label: shiftObj.nama || shiftObj.kode || '',
      clock_in: clockInIso,
      clock_out: clockOutIso,
      method: 'qr',
      clock_in_status: row.is_terlambat ? 'late' : 'ontime',
      clock_out_status: row.clock_out
        ? row.is_pulang_awal
          ? 'early_leave'
          : 'ontime'
        : null,
      late_reason: lateAlasan?.pilihan_alasan || null,
      late_reason_detail: lateAlasan?.deskripsi || null,
      early_leave_reason: earlyAlasan?.pilihan_alasan || null,
      early_leave_detail: earlyAlasan?.deskripsi || null,
      verification_status: verificationStatus,
      rejection_notes: primaryAlasan?.catatan_penolakan || null,
      verified_by: primaryAlasan?.admin?.nama || null,
      verified_at: fromDbTimestamp(primaryAlasan?.diproses_at),
      input_by: peserta.nama || 'QR Scanner',
      clock_in_photo: row.foto_in || null,
      clock_out_photo: row.foto_out || null,
      attendance_type: attendanceType,
      keterangan: row.keterangan || null,
      created_at: clockInIso || `${row.tanggal}T00:00:00+07:00`,
    }
  }, [])

  const fetchAttendances = useCallback(async () => {
    try {
      setLoading(true)

      const [{ data: shiftData }, { data: absensiData, error }] = await Promise.all([
        supabase.from('shift').select('*').order('id', { ascending: true }),
        supabase
          .from('absensi')
          .select(`
            *,
            peserta (
              id,
              nama,
              institusi,
              unit (
                nama_unit
              )
            ),
            shift (
              id,
              kode,
              nama,
              jam_mulai,
              jam_selesai
            ),
            alasan (
              id,
              jenis,
              pilihan_alasan,
              deskripsi,
              status,
              catatan_penolakan,
              diproses_at,
              admin (
                nama
              )
            )
          `)
          .order('id', { ascending: false }),
      ])

      if (Array.isArray(shiftData)) {
        setShifts(shiftData)
      }

      if (error) throw error

      const mapped = (absensiData || []).map(mapAttendanceRow)
      setAttendances(mapped)
      return mapped
    } catch (err) {
      console.error('Gagal mengambil data absensi dari Supabase:', err)
      setAttendances([])
      return []
    } finally {
      setLoading(false)
    }
  }, [mapAttendanceRow])

  useEffect(() => {
    LEGACY_KEYS.forEach((k) => localStorage.removeItem(k))
    fetchAttendances()
  }, [fetchAttendances])

  const resolveShiftId = async (shiftKey) => {
    const key = String(shiftKey || '').trim().toLowerCase()

    const localMatch = shifts.find(
      (s) =>
        s.kode?.toLowerCase() === key ||
        s.nama?.toLowerCase().includes(key) ||
        String(s.id) === key
    )
    if (localMatch) return localMatch.id

    const { data } = await supabase
      .from('shift')
      .select('id, kode, nama')
      .order('id', { ascending: true })

    if (Array.isArray(data) && data.length > 0) {
      setShifts(data)
      const dbMatch = data.find(
        (s) =>
          s.kode?.toLowerCase() === key ||
          s.nama?.toLowerCase().includes(key) ||
          String(s.id) === key
      )
      return dbMatch ? dbMatch.id : data[0].id
    }

    return 1
  }

  const getTodayRecord = (userId) => {
    const today = getTodayString()
    return (
      attendances.find(
        (a) => Number(a.user_id) === Number(userId) && a.date === today
      ) || null
    )
  }

  const clockIn = async ({
    profile,
    shift,
    reason,
    reason_detail,
    clock_in_photo,
  }) => {
    try {
      const pesertaId = Number(profile.id)
      const today = getTodayString()

      // Cek apakah sudah clock-in hari ini di database
      const { data: existingRow, error: checkErr } = await supabase
        .from('absensi')
        .select('id, clock_in')
        .eq('peserta_id', pesertaId)
        .eq('tanggal', today)
        .maybeSingle()

      if (checkErr) throw checkErr
      if (existingRow?.clock_in) {
        return { success: false, error: 'Anda sudah Clock In hari ini.' }
      }

      const shiftId = await resolveShiftId(shift)
      const photoUrl = await uploadAttendancePhoto(clock_in_photo, pesertaId, 'in')
      const isLateFlag = Boolean(reason || reason_detail)
      const nowStr = toDbTimestamp()

      const { data: inserted, error: insertErr } = await supabase
        .from('absensi')
        .insert({
          peserta_id: pesertaId,
          shift_id: shiftId,
          tanggal: today,
          clock_in: nowStr,
          foto_in: photoUrl,
          status_hadir: isLateFlag ? 'pending' : 'hadir',
          is_terlambat: isLateFlag,
          is_pulang_awal: false,
          keterangan: reason_detail || reason || null,
        })
        .select('id')
        .single()

      if (insertErr) throw insertErr

      // Jika terlambat, catat wajib ke tabel alasan & cek error-nya
      if (isLateFlag && inserted?.id) {
        const { error: alasanErr } = await supabase.from('alasan').insert({
          absensi_id: inserted.id,
          jenis: 'terlambat',
          pilihan_alasan: reason || 'Terlambat',
          deskripsi: reason_detail || reason || null,
          status: 'pending',
        })
        if (alasanErr) {
          console.error('Gagal menyimpan alasan terlambat:', alasanErr)
          throw new Error(`Absensi masuk tersimpan, tetapi alasan gagal dicatat: ${alasanErr.message}`)
        }
      }

      const freshList = await fetchAttendances()
      const createdRecord =
        freshList.find((r) => r.id === inserted.id) || getTodayRecord(pesertaId)

      return { success: true, record: createdRecord }
    } catch (err) {
      console.error('Error Clock In:', err)
      return {
        success: false,
        error: err.message || 'Gagal menyimpan data Clock In.',
      }
    }
  }

  const clockOut = async ({ userId, reason, reason_detail, status, clock_out_photo }) => {
    try {
      const pesertaId = Number(userId)
      const today = getTodayString()

      const { data: existingRow, error: findErr } = await supabase
        .from('absensi')
        .select('id, clock_in, clock_out')
        .eq('peserta_id', pesertaId)
        .eq('tanggal', today)
        .maybeSingle()

      if (findErr) throw findErr
      if (!existingRow) {
        return { success: false, error: 'Anda belum Clock In hari ini.' }
      }
      if (existingRow.clock_out) {
        return { success: false, error: 'Anda sudah Clock Out hari ini.' }
      }

      const isEarlyFlag = status === 'early_leave' || Boolean(reason || reason_detail)
      const nowStr = toDbTimestamp()
      const photoOutUrl = clock_out_photo
        ? await uploadAttendancePhoto(clock_out_photo, pesertaId, 'out')
        : null

      const updatePayload = {
        clock_out: nowStr,
        is_pulang_awal: isEarlyFlag,
      }

      if (photoOutUrl) {
        updatePayload.foto_out = photoOutUrl
      }

      if (isEarlyFlag) {
        updatePayload.status_hadir = 'pending'
        updatePayload.keterangan = reason_detail || reason || 'Pulang Awal'
      }

      const { error: updateErr } = await supabase
        .from('absensi')
        .update(updatePayload)
        .eq('id', existingRow.id)

      if (updateErr) throw updateErr

      if (isEarlyFlag) {
        const { error: alasanErr } = await supabase.from('alasan').insert({
          absensi_id: existingRow.id,
          jenis: 'pulang_awal',
          pilihan_alasan: reason || 'Pulang Awal',
          deskripsi: reason_detail || reason || null,
          status: 'pending',
        })
        if (alasanErr) {
          console.error('Gagal menyimpan alasan pulang awal:', alasanErr)
          throw new Error(`Clock Out tercatat, tetapi alasan izin pulang gagal disimpan: ${alasanErr.message}`)
        }
      }

      const freshList = await fetchAttendances()
      const updatedRecord =
        freshList.find((r) => r.id === existingRow.id) || getTodayRecord(pesertaId)

      return { success: true, record: updatedRecord }
    } catch (err) {
      console.error('Error Clock Out:', err)
      return {
        success: false,
        error: err.message || 'Gagal menyimpan data Clock Out.',
      }
    }
  }

  const countRejections = (userId) => {
    return attendances.filter(
      (a) =>
        Number(a.user_id) === Number(userId) &&
        a.verification_status === 'rejected'
    ).length
  }

  const verifyAttendance = async (
    id,
    action,
    notes,
    adminName,
    triggerBlacklistFn
  ) => {
    if (action === 'rejected' && (!notes || notes.trim() === '')) {
      return {
        success: false,
        error: 'Catatan penolakan wajib diisi sebelum menyimpan.',
      }
    }

    try {
      const record = attendances.find((a) => a.id === id)
      const nowStr = toDbTimestamp()

      // Cari admin_id dari sesi yang sedang login
      let adminId = null
      const { data: authData } = await supabase.auth.getUser()
      if (authData?.user?.id) {
        const { data: adminRow } = await supabase
          .from('admin')
          .select('id')
          .eq('auth_user_id', authData.user.id)
          .maybeSingle()
        adminId = adminRow?.id || null
      }

      // Update tabel absensi
      const { error: absErr } = await supabase
        .from('absensi')
        .update({
          status_hadir: action === 'approved' ? 'hadir' : 'rejected',
          keterangan: action === 'rejected' ? notes.trim() : record?.keterangan || null,
        })
        .eq('id', id)

      if (absErr) throw absErr

      // Cek apakah sudah ada baris di tabel alasan untuk absensi_id ini
      const { data: existingAlasan } = await supabase
        .from('alasan')
        .select('id')
        .eq('absensi_id', id)

      if (Array.isArray(existingAlasan) && existingAlasan.length > 0) {
        await supabase
          .from('alasan')
          .update({
            status: action,
            catatan_penolakan: action === 'rejected' ? notes.trim() : null,
            diproses_oleh: adminId,
            diproses_at: nowStr,
          })
          .eq('absensi_id', id)
      } else if (action === 'rejected') {
        await supabase.from('alasan').insert({
          absensi_id: id,
          jenis: 'verifikasi_admin',
          pilihan_alasan: 'Ditolak Admin',
          deskripsi: notes.trim(),
          status: 'rejected',
          catatan_penolakan: notes.trim(),
          diproses_oleh: adminId,
          diproses_at: nowStr,
        })
      }

      const freshList = await fetchAttendances()

      if (action === 'approved' || !record) {
        return { success: true }
      }

      const totalRejections = freshList.filter(
        (a) =>
          Number(a.user_id) === Number(record.user_id) &&
          a.verification_status === 'rejected'
      ).length

      let blacklistTriggered = false
      let blacklistInstitution = null

      if (totalRejections > 3 && record.institution_name && triggerBlacklistFn) {
        const result = await triggerBlacklistFn(
          record.institution_name,
          `Akumulasi penolakan absensi > 3 kali (intern: ${record.user_name})`
        )
        if (result?.triggered) {
          blacklistTriggered = true
          blacklistInstitution = record.institution_name
        }
      }

      return {
        success: true,
        blacklistTriggered,
        blacklistInstitution,
        totalRejections,
      }
    } catch (err) {
      console.error('Gagal memverifikasi absensi:', err)
      return {
        success: false,
        error: err.message || 'Gagal memproses verifikasi absensi.',
      }
    }
  }

  const updateVerification = async (id, status) => {
    return verifyAttendance(id, status, status === 'rejected' ? 'Ditolak' : '', 'Admin', null)
  }

  const deleteRecord = async (id) => {
    await supabase.from('alasan').delete().eq('absensi_id', id)
    const { error } = await supabase.from('absensi').delete().eq('id', id)
    if (error) throw error
    await fetchAttendances()
  }

  const getFilteredAttendances = useCallback(
    ({ name, unit, date, shift, status } = {}) => {
      return attendances.filter((a) => {
        if (name && !a.user_name?.toLowerCase().includes(name.toLowerCase())) return false
        if (unit && a.unit !== unit) return false
        if (date && a.date !== date) return false
        if (shift && a.shift !== shift) return false
        if (status && a.verification_status !== status) return false
        return true
      })
    },
    [attendances]
  )

  const getStats = useCallback(() => {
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
  }, [attendances])

  return (
    <AttendanceContext.Provider
      value={{
        attendances,
        loading,
        shifts,
        refreshAttendances: fetchAttendances,
        getTodayRecord,
        clockIn,
        clockOut,
        countRejections,
        verifyAttendance,
        updateVerification,
        deleteRecord,
        getFilteredAttendances,
        getStats,
      }}
    >
      {children}
    </AttendanceContext.Provider>
  )
}

export const useAttendance = () => useContext(AttendanceContext)