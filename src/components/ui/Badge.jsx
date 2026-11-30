import { cn } from '../../lib/utils'

// Status badge tetap pakai warna sistem agar makna terbaca jelas
// (hijau = disetujui, merah = ditolak, kuning = peringatan, dll)
// Badge netral (gray) pakai palette
const variants = {
  green:  'bg-green-100  text-green-800',
  yellow: 'bg-amber-100  text-amber-800',
  blue:   'bg-sky-100    text-sky-800',
  red:    'bg-red-100    text-red-800',
  purple: 'bg-violet-100 text-violet-800',
  gray:   '',   // pakai inline style
}

export default function Badge({ color = 'gray', children, className }) {
  const isGray = color === 'gray'
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold',
        !isGray && variants[color],
        className
      )}
      style={isGray
        ? { backgroundColor: 'var(--beige)', color: 'var(--text)' }
        : undefined
      }
    >
      {children}
    </span>
  )
}
