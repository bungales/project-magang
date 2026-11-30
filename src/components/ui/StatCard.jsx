export default function StatCard({ title, value, icon: Icon, color = 'default', subtitle }) {
  // Semua stat card pakai palette 3 warna
  // Hanya icon background yang membedakan lewat opacity teagreen
  const iconBg = {
    blue:   'rgba(204,213,174,0.5)',
    green:  'rgba(204,213,174,0.5)',
    yellow: 'rgba(233,237,201,0.8)',
    red:    'rgba(204,213,174,0.5)',
    purple: 'rgba(204,213,174,0.5)',
    default:'rgba(204,213,174,0.5)',
  }

  return (
    <div
      className="rounded-2xl p-5 hover:shadow-md transition-shadow duration-200"
      style={{
        backgroundColor: 'var(--white)',
        border: '1.5px solid var(--beige)',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium leading-snug" style={{ color: 'var(--muted)' }}>
            {title}
          </p>
          <p className="text-3xl font-bold mt-1 leading-none" style={{ color: 'var(--text)' }}>
            {value}
          </p>
          {subtitle && (
            <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className="p-3 rounded-xl shrink-0"
            style={{ backgroundColor: iconBg[color] || iconBg.default }}
          >
            <Icon size={22} style={{ color: 'var(--text)' }} />
          </div>
        )}
      </div>
    </div>
  )
}
