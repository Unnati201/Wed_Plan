import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchStats, fetchApprovals } from '../store/appSlice.js'
import { fetchLeads } from '../store/leadsSlice.js'
import StatCard from '../components/StatCard.jsx'
import ApprovalQueue from '../components/ApprovalQueue.jsx'
import LeadCard from '../components/LeadCard.jsx'
import { UsersIcon, DocumentTextIcon, CheckBadgeIcon, ClockIcon } from '@heroicons/react/24/outline'
import { Link } from 'react-router-dom'

export default function Dashboard() {
  const dispatch = useDispatch()
  const { stats, approvals, loading } = useSelector(s => s.app)
  const { items: leads, loading: leadsLoading } = useSelector(s => s.leads)
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  useEffect(() => {
    dispatch(fetchStats())
    dispatch(fetchApprovals())
    dispatch(fetchLeads({ limit: 6 }))
  }, [dispatch])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Good morning, Unnati! 👋</h1>
          <p className="text-sm text-gray-500 mt-1">{today}</p>
        </div>
        {stats?.time_saved_hours > 0 && (
          <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-xl px-4 py-2">
            <span className="text-green-600 font-bold text-sm">🤖 {stats.time_saved_hours}h</span>
            <span className="text-green-700 text-xs">saved by AI this month</span>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Leads"
          value={stats?.total_leads ?? '—'}
          icon={UsersIcon}
          color="rose"
          subtitle="all time"
          loading={loading}
        />
        <StatCard
          title="Proposals Sent"
          value={stats?.proposals_sent ?? '—'}
          icon={DocumentTextIcon}
          color="blue"
          subtitle="approved & sent"
          loading={loading}
        />
        <StatCard
          title="Pending Approvals"
          value={approvals.length}
          icon={ClockIcon}
          color={approvals.length > 0 ? 'amber' : 'green'}
          subtitle={approvals.length > 0 ? 'need your action' : 'all clear!'}
        />
        <StatCard
          title="Bookings Confirmed"
          value={stats?.bookings ?? '—'}
          icon={CheckBadgeIcon}
          color="green"
          subtitle={stats?.conversion_rate != null ? `${stats.conversion_rate}% conversion` : ''}
          loading={loading}
        />
      </div>

      {/* AI Impact Banner */}
      {(stats?.total_leads > 0) && (
        <div className="rounded-2xl bg-gradient-to-r from-rose-600 via-pink-600 to-rose-700 p-5 text-white shadow-lg">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <p className="font-semibold text-lg">🤖 WeddingAI is working for you</p>
              <p className="text-rose-100 text-sm mt-1">
                Processed <strong>{stats.total_leads} inquiries</strong> automatically — saving your team approx.{' '}
                <strong>{stats.time_saved_hours} hours</strong> of manual work
                {stats.time_saved_hours > 0 && ` (est. ₹${(stats.time_saved_hours * 284).toLocaleString('en-IN')} saved)`}
              </p>
            </div>
            <div className="flex gap-6 text-center">
              <div>
                <p className="text-2xl font-bold">{stats?.status_breakdown?.qualified || 0}</p>
                <p className="text-xs text-rose-200">Qualified</p>
              </div>
              <div>
                <p className="text-2xl font-bold">{stats?.status_breakdown?.hot || 0}</p>
                <p className="text-xs text-rose-200">Hot Leads</p>
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.proposals_sent || 0}</p>
                <p className="text-xs text-rose-200">Proposals</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-5 gap-6">
        {/* Approval Queue — wider */}
        <div className="lg:col-span-2">
          <div className="card p-5 h-full">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                <ClockIcon className="w-5 h-5 text-amber-500" />
                Pending Approvals
              </h2>
              {approvals.length > 0 && (
                <span className="bg-red-100 text-red-700 text-xs font-bold px-2.5 py-0.5 rounded-full">{approvals.length}</span>
              )}
            </div>
            <ApprovalQueue compact />
          </div>
        </div>

        {/* Recent Leads — wider */}
        <div className="lg:col-span-3">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900">Recent Leads</h2>
            <Link to="/leads" className="text-sm text-rose-600 hover:text-rose-700 font-medium">View all →</Link>
          </div>
          <div className="space-y-2">
            {leadsLoading && (
              [...Array(4)].map((_, i) => (
                <div key={i} className="card p-4 animate-pulse h-20 bg-gray-50" />
              ))
            )}
            {!leadsLoading && leads.length === 0 && (
              <div className="card p-10 text-center">
                <p className="text-3xl mb-2">💍</p>
                <p className="text-gray-500 font-medium">No leads yet</p>
                <p className="text-sm text-gray-400 mt-1">When couples reach out, they'll appear here</p>
              </div>
            )}
            {!leadsLoading && leads.slice(0, 5).map(l => <LeadCard key={l.lead_id} lead={l} />)}
          </div>
        </div>
      </div>

      {/* Status breakdown row */}
      {stats?.status_breakdown && Object.keys(stats.status_breakdown).length > 0 && (
        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Pipeline Overview</h2>
          <div className="flex flex-wrap gap-3">
            {Object.entries(stats.status_breakdown).map(([status, count]) => (
              <Link key={status} to={`/leads?status=${status}`}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 hover:border-rose-300 hover:bg-rose-50 transition-all group">
                <span className={`badge-${status} text-xs`}>{status.replace(/_/g, ' ')}</span>
                <span className="font-bold text-gray-900 group-hover:text-rose-700">{count}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
