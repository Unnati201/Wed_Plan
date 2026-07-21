import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchStats } from '../store/appSlice.js'
import StatCard from '../components/StatCard.jsx'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { UsersIcon, ArrowTrendingUpIcon, ClockIcon, DocumentTextIcon } from '@heroicons/react/24/outline'

const COLORS = ['#e11d48', '#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899', '#14b8a6']

const STATUS_LABELS = {
  intake: 'Intake', proposal_ready: 'Proposal Ready', proposal_sent: 'Sent',
  negotiating: 'Negotiating', booked: 'Booked', lost: 'Lost', new: 'New',
}

function Section({ title, children, className = '' }) {
  return (
    <div className={`card p-5 ${className}`}>
      <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">{title}</h3>
      {children}
    </div>
  )
}

function EmptyChart({ msg = 'No data yet' }) {
  return (
    <div className="flex flex-col items-center justify-center h-48 text-gray-400">
      <span className="text-3xl mb-2">📊</span>
      <p className="text-sm">{msg}</p>
    </div>
  )
}

export default function Analytics() {
  const dispatch = useDispatch()
  const { stats, loading } = useSelector(s => s.app)

  useEffect(() => { dispatch(fetchStats()) }, [dispatch])

  const statusData = stats
    ? Object.entries(stats.status_breakdown || {}).map(([name, value]) => ({ name: STATUS_LABELS[name] || name, value }))
    : []

  const sourceData = stats
    ? Object.entries(stats.source_breakdown || {}).map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1), value,
      }))
    : []

  const monthlyData = stats?.monthly_leads || []

  const funnelData = stats ? [
    { name: 'Total Inquiries', value: stats.total_leads || 0, fill: '#e11d48' },
    { name: 'Qualified', value: (stats.status_breakdown?.qualified || 0) + (stats.status_breakdown?.hot || 0) + (stats.status_breakdown?.proposal_ready || 0) + (stats.status_breakdown?.proposal_sent || 0) + (stats.status_breakdown?.negotiating || 0) + (stats.status_breakdown?.booked || 0), fill: '#f59e0b' },
    { name: 'Proposals Sent', value: stats.proposals_sent || 0, fill: '#3b82f6' },
    { name: 'Bookings', value: stats.bookings || 0, fill: '#10b981' },
  ] : []

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="text-sm text-gray-500 mt-1">Performance overview for your wedding planning pipeline</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Leads" value={stats?.total_leads ?? '—'} icon={UsersIcon} color="rose" loading={loading} />
        <StatCard title="Conversion Rate" value={stats?.conversion_rate != null ? `${stats.conversion_rate}%` : '—'} icon={ArrowTrendingUpIcon} color="green" subtitle="leads → bookings" loading={loading} />
        <StatCard title="Hours Saved" value={stats?.time_saved_hours != null ? `${stats.time_saved_hours}h` : '—'} icon={ClockIcon} color="amber" subtitle="est. vs manual" loading={loading} />
        <StatCard title="Proposals Sent" value={stats?.proposals_sent ?? '—'} icon={DocumentTextIcon} color="blue" loading={loading} />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Monthly volume */}
        <Section title="📈 Monthly Lead Volume">
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} />
                <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12, border: '1px solid #e5e7eb' }} />
                <Line type="monotone" dataKey="count" stroke="#e11d48" strokeWidth={2.5}
                  dot={{ fill: '#e11d48', r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : <EmptyChart />}
        </Section>

        {/* Lead by source */}
        <Section title="📣 Leads by Source">
          {sourceData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={sourceData} barSize={40}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#6b7280' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} />
                <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12, border: '1px solid #e5e7eb' }} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {sourceData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyChart />}
        </Section>

        {/* Status pie */}
        <Section title="🔵 Lead Status Distribution">
          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name"
                  cx="50%" cy="50%" outerRadius={80} innerRadius={40}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}>
                  {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <EmptyChart />}
        </Section>

        {/* Funnel */}
        <Section title="🎯 Conversion Funnel">
          {funnelData.some(d => d.value > 0) ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={funnelData} layout="vertical" barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#6b7280' }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#6b7280' }} width={110} />
                <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12, border: '1px solid #e5e7eb' }} />
                <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                  {funnelData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : <EmptyChart />}
        </Section>
      </div>

      {/* AI Impact */}
      <div className="rounded-2xl bg-gradient-to-r from-rose-600 to-pink-700 p-6 text-white">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h3 className="font-bold text-lg">🤖 WeddingAI Impact Summary</h3>
            <p className="text-rose-100 text-sm mt-1.5 max-w-lg">
              Based on <strong>{stats?.total_leads || 0} inquiries</strong> processed — your AI agent has saved approximately{' '}
              <strong>{stats?.time_saved_hours || 0} hours</strong> of coordinator time, equivalent to{' '}
              <strong>₹{((stats?.time_saved_hours || 0) * 284).toLocaleString('en-IN')}</strong> in labour costs.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="bg-white/15 rounded-xl px-4 py-3">
              <p className="text-2xl font-bold">{stats?.total_leads || 0}</p>
              <p className="text-xs text-rose-200 mt-0.5">Processed</p>
            </div>
            <div className="bg-white/15 rounded-xl px-4 py-3">
              <p className="text-2xl font-bold">{stats?.proposals_sent || 0}</p>
              <p className="text-xs text-rose-200 mt-0.5">Proposals</p>
            </div>
            <div className="bg-white/15 rounded-xl px-4 py-3">
              <p className="text-2xl font-bold">{stats?.bookings || 0}</p>
              <p className="text-xs text-rose-200 mt-0.5">Booked</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
