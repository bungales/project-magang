
import { supabase } from './supabase'

// Upload foto absensi ke Supabase Storage
export const uploadAttendancePhoto = async ({
  photo,
  pesertaId,
  attendanceDate,
  type,
}) => {
  if (!photo) {
    throw new Error('Foto absensi tidak ditemukan.')
  }

  try {
    // Mengubah Base64 menjadi Blob
    const response = await fetch(photo)
    const blob = await response.blob()

    // Nama file dibuat unik
    const fileName = `${type}-${Date.now()}.jpg`

    // Lokasi penyimpanan foto
    const filePath = `${pesertaId}/${attendanceDate}/${fileName}`

    // Upload ke bucket foto-absensi
    const { data, error } = await supabase.storage
      .from('foto-absensi')
      .upload(filePath, blob, {
        contentType: 'image/jpeg',
        upsert: false,
      })

    if (error) throw error

    // Mengembalikan path file untuk disimpan ke database
    return data.path
  } catch (error) {
    console.error('Upload foto gagal:', error)
    throw error
  }
}
