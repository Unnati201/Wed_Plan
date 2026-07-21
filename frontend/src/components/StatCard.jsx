const palettes = {
  rose:   { bg: 'from-rose-500 to-pink-600',   light: 'bg-rose-50',   text: 'text-rose-600',   ring: 'ring-rose-100' },
  green:  { bg: 'from-green-500 to-emerald-600', light: 'bg-green-50',  text: 'text-green-600',  ring: 'ring-green-100' },
  amber:  { bg: 'from-amber-400 to-orange-500',  light: 'bg-amber-50',  text: 'text-amber-600',  ring: 'ring-amber-100' },
  blue:   { bg: 'from-blue-500 to-indigo-600',   light: 'bg-blue-50',   text: 'text-blue-600',   ring: 'ring-blue-100' },
  purple: { bg: 'from-purple-500 to-violet-600', light: 'bg-purple-50', text: 'text-purple-600', ring: 'ring-purple-100' },
}

export default function StatCard({ title, value, subtitle, icon: Icon, color = 'rose', loading, trend, trendUp }) {
  const p = palettes[color] || palettes.rose

  if (loading) return (
    <div className="card p-5 animate-pulse">
      <div className="flex items-start justify-between mb-4">
        <div className="h-3.5 bg-gray-100 rounded-full w-24" />
        <div className="w-10 h-10 bg-gray-100 rounded-xl" />
      </div>
      <div className="h-8 bg-gray-100 rounded-lg w-20 mb-2" />
      <div className="h-3 bg-gray-50 rounded-full w-32" />
    </div>
  )

  return (
    <div className={`card p-5 hover:shadow-md transition-all duration-200 ring-1 ${p.ring}`}>
      <div className="flex items-start justify-between mb-4">
        <p className="text-sm font-medium text-gray-500">{title}</p>
        {Icon && (
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${p.bg} flex items-center justify-center shadow-sm flex-shrink-0`}>
            <Icon className="w-5 h-5 text-white" />
          </div>
        )}
      </div>
      <p className="text-3xl font-bold text-gray-900 tabular-nums leading-none mb-1.5">{value ?? '—'}</p>
      <div className="flex items-center gap-1.5">
        {trend !== undefined && (
          <span className={`text-xs font-semibold ${trendUp ? 'text-green-600' : 'text-red-500'}`}>
            {trendUp ? '↑' : '↓'} {trend}
          </span>
        )}
        {subtitle && <span className="text-xs text-gray-400">{subtitle}</span>}
      </div>
    </div>
  )
}
