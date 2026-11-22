import { clsx } from 'clsx'
import { format, parseISO } from 'date-fns'
import { id } from 'date-fns/locale'

export function cn(...inputs) {
  return clsx(inputs)
}

// Get current Jakarta time
export function getJakartaTime() {
  return new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }))
}

export function formatTime(date) {
  if (!date) return '-'
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
}

export function formatDate(date) {
  if (!date) return '-'
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('id-ID', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    timeZone: 'Asia/Jakarta'
  })
}

export function formatDateShort(date) {
  if (!date) return '-'
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('id-ID', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    timeZone: 'Asia/Jakarta'
  })
}

export function getTodayString() {
  const now = getJakartaTime()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getTimeString(date) {
  const d = date || getJakartaTime()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function isLate(shift, clockInTime) {
  const now = clockInTime || getJakartaTime()
  const shiftInMinutes = shift.clockInHour * 60 + shift.clockInMinute
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  return nowMinutes > shiftInMinutes
}

export function isEarlyLeave(shift, clockOutTime) {
  const now = clockOutTime || getJakartaTime()
  const shiftOutMinutes = shift.clockOutHour * 60 + shift.clockOutMinute
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  return nowMinutes < shiftOutMinutes
}

export function isOvertime(shift, clockOutTime) {
  const now = clockOutTime || getJakartaTime()
  const shiftOutMinutes = shift.clockOutHour * 60 + shift.clockOutMinute
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  return nowMinutes > shiftOutMinutes
}

export function getAttendanceStatus(shift, type, time) {
  if (type === 'clock_in') {
    return isLate(shift, time) ? 'late' : 'ontime'
  }
  if (type === 'clock_out') {
    if (isOvertime(shift, time)) return 'overtime'
    if (isEarlyLeave(shift, time)) return 'early_leave'
    return 'ontime'
  }
  return 'ontime'
}

export function generateId() {
  return `IPAS-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`
}
