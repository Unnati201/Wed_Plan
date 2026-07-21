import { useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchLead } from '../store/leadsSlice.js'
import { fetchApprovals } from '../store/appSlice.js'
import ProposalPreview from '../components/ProposalPreview.jsx'
import {
  ArrowLeftIcon, MapPinIcon, UsersIcon, CalendarDaysIcon,
  CurrencyRupeeIcon, SparklesIcon, PhoneIcon, EnvelopeIcon,
} from '@heroicons/react/24/outline'
import { formatDistanceToNow, format } from 'date-fns'

const STATUS_COLORS = {
  intake: 'bg-gray-100 text-gray-600',
  proposal_ready: 'bg-blue-100 text-blue-700',
  proposal_sent: 'bg-indigo-100 text-indigo-700',
  negotiating: 'bg-violet-100 text-violet-700',
  booked: 'bg-green-100 text-green-700',
  lost: 'bg-red-100 text-red-600',
  new: 'bg-gray-100 text-gray-600',
}

const CLASSIFICATION_COLORS = {
  hot: 'bg-rose-100 text-rose-700 border border-rose-200',
  qualified: 'bg-blue-100 text-blue-700',
  unqualified: 'bg-gray-100 text-gray-500',
}

function ChatBubble({ msg }) {
  const isAgent = msg.role === 'agent' || msg.role === 'assistant'
  return (
    <div className={`flex ${isAgent ? 'justify-start' : 'justify-end'} mb-2.5`}>
      {isAgent && (
        <div className="w-6 h-6 rounded-full bg-rose-100 flex items-center justify-center flex-shrink-0 mr-2 mt-auto mb-1">
          <span className="text-xs">💍</span>
        </div>
      )}
      <div className={`max-w-[78%] px-3.5 py-2 rounded-2xl text-sm leading-relaxed
        ${isAgent
          ? 'bg-rose-50 text-gray-800 rounded-tl-sm border border-rose-100'
          : 'bg-gray-800 text-white rounded-tr-sm'}`}>
        {msg.content}
        {msg.timestamp && (
          <p className={`text-[10px] mt-1 ${isAgent ? 'text-gray-400' : 'text-gray-400'}`}>
            {format(new Date(msg.timestamp), 'HH:mm')}
          </p>
        )}
      </div>
    </div>
  )
}

function ProfilePill({ icon: Icon, label, value, color = 'text-gray-700' }) {
  if (!value) return null
  return (
    <div className="flex items-start gap-2.5 p-3 bg-gray-50 rounded-xl">
      <Icon className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
      <div>
        <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wide">{label}</p>
        <p className={`text-sm font-semibold ${color} mt-0.5`}>{value}</p>
      </div>
    </div>
  )
}

function fmtBudget(min, max) {
  const fmt = n => {
    const v = Number(n)
    if (v >= 10_000_000) return `₹${(v/10_000_000).toFixed(1)}Cr`
    if (v >= 100_000) return `₹${(v/100_000).toFixed(0)}L`
    return `₹${v.toLocaleString('en-IN')}`
  }
  if (!min && !max) return null
  if (min && max) return `${fmt(min)} – ${fmt(max)}`
  return fmt(min || max)
}

const EVENT_ICONS = {
  created: '🆕', classified: '🔍', profiled: '👤',
  proposal_generated: '📋', proposal_sent: '✅', booked: '💍',
}

export default function LeadDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { current, loading } = useSelector(s => s.leads)
  const approvals = useSelector(s => s.app.approvals)

  useEffect(() => {
    dispatch(fetchLead(id))
    dispatch(fetchApprovals())
  }, [id, dispatch])

  if (loading || !current) return (
    <div className="flex flex-col items-center justify-center h-64 gap-3">
      <div className="w-8 h-8 border-2 border-rose-600 border-t-transparent rounded-full animate-spin" />
      <p className="text-sm text-gray-400">Loading lead details…</p>
    </div>
  )

  const { lead, profile, proposals = [], events = [] } = current
  const latestProposal = proposals[0]
  const pendingApproval = approvals.find(a => a.lead_id === id && a.status === 'pending')
  const messages = lead?.state_json?.messages || []
  const initials = lead?.sender_name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?'

  return (
    <div className="space-y-4">
      {/* Back */}
      <button onClick={() => navigate('/leads')}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-rose-600 transition-colors font-medium">
        <ArrowLeftIcon className="w-4 h-4" /> Back to Leads
      </button>

      {/* Hero header */}
      <div className="card p-5">
        <div className="flex items-start gap-4 flex-wrap">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center text-white font-bold text-xl shadow-md flex-shrink-0">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-gray-900">{lead?.sender_name || 'Unknown'}</h1>
            <div className="flex gap-2 mt-2 flex-wrap">
              {lead?.classification && (
                <span className={`badge text-xs font-semibold ${CLASSIFICATION_COLORS[lead.classification] || 'bg-gray-100'}`}>
                  {lead.classification === 'hot' ? '🔥' : lead.classification === 'qualified' ? '✓' : '•'} {lead.classification}
                </span>
              )}
              {lead?.status && (
                <span className={`badge text-xs capitalize ${STATUS_COLORS[lead.status] || 'bg-gray-100'}`}>
                  {lead.status.replace(/_/g, ' ')}
                </span>
              )}
              {lead?.source && (
                <span className="badge bg-gray-100 text-gray-600 text-xs">
                  {lead.source === 'whatsapp' ? '💬' : lead.source === 'email' ? '📧' : '🌐'} {lead.source}
                </span>
              )}
            </div>
            <div className="flex gap-4 mt-3 text-xs text-gray-500 flex-wrap">
              {lead?.sender_phone && (
                <span className="flex items-center gap-1">
                  <PhoneIcon className="w-3.5 h-3.5" /> {lead.sender_phone}
                </span>
              )}
              {lead?.sender_email && (
                <span className="flex items-center gap-1">
                  <EnvelopeIcon className="w-3.5 h-3.5" /> {lead.sender_email}
                </span>
              )}
              {lead?.created_at && (
                <span className="text-gray-400">
                  {formatDistanceToNow(new Date(lead.created_at), { addSuffix: true })}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* LEFT COLUMN */}
        <div className="space-y-4">
          {/* Wedding Profile */}
          {profile && (
            <div className="card p-4">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <SparklesIcon className="w-4 h-4 text-rose-400" /> Wedding Profile
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <ProfilePill icon={CalendarDaysIcon} label="Wedding Date"
                  value={profile.wedding_date ? format(new Date(profile.wedding_date), 'd MMM yyyy') : null} />
                <ProfilePill icon={UsersIcon} label="Guests"
                  value={profile.guest_count ? `${profile.guest_count} guests` : null} />
                <ProfilePill icon={MapPinIcon} label="Location" value={profile.location} />
                <ProfilePill icon={CurrencyRupeeIcon} label="Budget"
                  value={fmtBudget(profile.budget_min, profile.budget_max)} color="text-rose-700" />
                {profile.style_tags?.length > 0 && (
                  <div className="col-span-2 p-3 bg-gray-50 rounded-xl">
                    <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wide mb-2">Style Tags</p>
                    <div className="flex gap-1.5 flex-wrap">
                      {profile.style_tags.map(s => (
                        <span key={s} className="badge bg-rose-100 text-rose-700 capitalize text-xs">{s}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Conversation */}
          <div className="card overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-50 flex items-center justify-between">
              <h3 className="font-semibold text-sm text-gray-900">WhatsApp Conversation</h3>
              <span className="text-xs text-gray-400">{messages.length} messages</span>
            </div>
            <div className="p-4 h-72 overflow-y-auto scrollbar-thin bg-[#f0f0f0]/30">
              {messages.length === 0
                ? (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400">
                    <p className="text-2xl mb-2">💬</p>
                    <p className="text-sm">No messages yet</p>
                  </div>
                )
                : messages.map((m, i) => <ChatBubble key={i} msg={m} />)
              }
            </div>
          </div>

          {/* Timeline */}
          <div className="card p-4">
            <h3 className="font-semibold text-sm text-gray-900 mb-4">Activity Timeline</h3>
            {events.length === 0 ? (
              <p className="text-sm text-gray-400">No events recorded</p>
            ) : (
              <div className="relative">
                <div className="absolute left-3 top-0 bottom-0 w-px bg-gray-100" />
                <div className="space-y-4">
                  {events.map((e, i) => (
                    <div key={e.event_id || i} className="flex gap-3 relative">
                      <div className="w-6 h-6 rounded-full bg-rose-100 border-2 border-white flex items-center justify-center flex-shrink-0 z-10 text-xs">
                        {EVENT_ICONS[e.event_type] || '•'}
                      </div>
                      <div className="flex-1 pb-1">
                        <p className="text-sm text-gray-700 font-medium">{e.description}</p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {formatDistanceToNow(new Date(e.created_at), { addSuffix: true })}
                          {e.actor && ` · ${e.actor}`}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN — Proposal */}
        <div>
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <span>📋</span> Wedding Proposal
            {proposals.length > 1 && (
              <span className="text-xs text-gray-400 font-normal">{proposals.length} versions</span>
            )}
          </h3>
          <ProposalPreview
            proposal={latestProposal}
            leadName={lead?.sender_name}
            approvalId={pendingApproval?.approval_id}
          />
        </div>
      </div>
    </div>
  )
}
