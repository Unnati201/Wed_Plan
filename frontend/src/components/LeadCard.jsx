import { useNavigate } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'

const SOURCE_PILL = {
  whatsapp: { bg: 'bg-green-100 text-green-700', label: '💬 WhatsApp' },
  email:    { bg: 'bg-blue-100 text-blue-700',   label: '📧 Email' },
  website:  { bg: 'bg-purple-100 text-purple-700', label: '🌐 Website' },
}

const CLASS_COLOR = {
  hot: 'bg-rose-500', qualified: 'bg-blue-500',
  unqualified: 'bg-gray-400', spam: 'bg-red-400',
}

const STATUS_DOT = {
  booked: 'bg-green-500', proposal_sent: 'bg-blue-500',
  proposal_ready: 'bg-purple-500', negotiating: 'bg-indigo-500',
  intake: 'bg-amber-500', new: 'bg-gray-400', lost: 'bg-red-400',
}

function initials(name) {
  if (!name) return '?'
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

function fmt(n) {
  if (!n) return null
  const v = Number(n)
  if (v >= 10_000_000) return `₹${(v / 10_000_000).toFixed(1)}Cr`
  if (v >= 100_000) return `₹${(v / 100_000).toFixed(0)}L`
  if (v >= 1_000) return `₹${(v / 1_000).toFixed(0)}K`
  return `₹${v}`
}

export default function LeadCard({ lead }) {
  const navigate = useNavigate()
  const { lead_id, sender_name, sender_phone, source, classification, status, received_at, lead_profiles } = lead
  const profile = Array.isArray(lead_profiles) ? lead_profiles[0] : lead_profiles

  return (
    <div onClick={() => navigate(`/leads/${lead_id}`)}
      className="card-hover p-4 group">
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className={`w-11 h-11 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 shadow-sm ${CLASS_COLOR[classification] || 'bg-gray-400'}`}>
          {initials(sender_name)}
        </div>

        <div className="flex-1 min-w-0">
          {/* Name + classification */}
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-gray-900 text-sm group-hover:text-rose-700 transition-colors truncate">{sender_name || 'Unknown'}</p>
            {classification && <span className={`badge-${classification}`}>{classification}</span>}
          </div>

          {/* Phone */}
          <p className="text-xs text-gray-500 mt-0.5 truncate">{sender_phone || '—'}</p>

          {/* Profile summary */}
          {profile && (profile.wedding_date || profile.location || profile.budget_max) && (
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1.5 text-xs text-gray-500">
              {profile.wedding_date && <span className="flex items-center gap-1">📅 {profile.wedding_date}</span>}
              {profile.location && <span className="flex items-center gap-1">📍 {profile.location}</span>}
              {profile.budget_max && <span className="flex items-center gap-1">💰 {fmt(profile.budget_min)}–{fmt(profile.budget_max)}</span>}
              {profile.guest_count && <span className="flex items-center gap-1">👥 {profile.guest_count} guests</span>}
            </div>
          )}

          {/* Source + Status */}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {source && (
              <span className={`badge text-[11px] ${SOURCE_PILL[source]?.bg || 'bg-gray-100 text-gray-600'}`}>
                {SOURCE_PILL[source]?.label || source}
              </span>
            )}
            <span className={`badge-${status} text-[11px]`}>
              <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 ${STATUS_DOT[status] || 'bg-gray-400'}`} />
              {status?.replace(/_/g, ' ')}
            </span>
          </div>
        </div>

        {/* Time */}
        <div className="text-[11px] text-gray-400 flex-shrink-0 mt-0.5">
          {received_at ? formatDistanceToNow(new Date(received_at), { addSuffix: true }) : ''}
        </div>
      </div>
    </div>
  )
}
