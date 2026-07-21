import { useEffect, useState, useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchLeads } from '../store/leadsSlice.js'
import LeadCard from '../components/LeadCard.jsx'
import { MagnifyingGlassIcon, FunnelIcon } from '@heroicons/react/24/outline'

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'intake', label: 'Intake' },
  { key: 'proposal_ready', label: 'Proposal Ready' },
  { key: 'proposal_sent', label: 'Sent' },
  { key: 'negotiating', label: 'Negotiating' },
  { key: 'booked', label: 'Booked' },
  { key: 'lost', label: 'Lost' },
]

const CLASSIFICATION_COLORS = {
  hot: 'text-rose-600 font-bold',
  qualified: 'text-blue-600',
  unqualified: 'text-gray-500',
}

export default function Leads() {
  const dispatch = useDispatch()
  const { items: leads, total, loading } = useSelector(s => s.leads)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [source, setSource] = useState('')
  const [page, setPage] = useState(1)

  const load = useCallback(() => {
    dispatch(fetchLeads({ status: status === 'all' ? undefined : status, source: source || undefined, page, limit: 20 }))
  }, [dispatch, status, source, page])

  useEffect(() => { load() }, [load])

  const filtered = search
    ? leads.filter(l =>
        l.sender_name?.toLowerCase().includes(search.toLowerCase()) ||
        l.sender_phone?.includes(search) ||
        l.sender_email?.toLowerCase().includes(search.toLowerCase()))
    : leads

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Leads</h1>
          <p className="text-sm text-gray-500 mt-0.5">{total} total inquiries</p>
        </div>
      </div>

      {/* Search + Filter row */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            className="input pl-9"
            placeholder="Search name, phone, email…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select className="input w-auto min-w-32" value={source} onChange={e => { setSource(e.target.value); setPage(1) }}>
          <option value="">All Sources</option>
          <option value="whatsapp">💬 WhatsApp</option>
          <option value="email">📧 Email</option>
          <option value="website">🌐 Website</option>
        </select>
      </div>

      {/* Status tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
        {STATUS_TABS.map(({ key, label }) => (
          <button key={key} onClick={() => { setStatus(key); setPage(1) }}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150
              ${status === key
                ? 'bg-rose-600 text-white shadow-sm shadow-rose-200'
                : 'bg-white text-gray-600 border border-gray-200 hover:border-rose-300 hover:text-rose-600'
              }`}>
            {label}
          </button>
        ))}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card p-4 animate-pulse h-28 bg-gray-50" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-20">
          <p className="text-5xl mb-4">💍</p>
          <p className="font-semibold text-gray-600 text-lg">No leads found</p>
          <p className="text-sm text-gray-400 mt-2">Try changing filters or search terms</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(l => <LeadCard key={l.lead_id} lead={l} />)}
        </div>
      )}

      {/* Pagination */}
      {total > 20 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button className="btn-secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
          <span className="text-sm text-gray-500 font-medium">Page {page} of {Math.ceil(total / 20)}</span>
          <button className="btn-secondary" disabled={page >= Math.ceil(total / 20)} onClick={() => setPage(p => p + 1)}>Next →</button>
        </div>
      )}
    </div>
  )
}
