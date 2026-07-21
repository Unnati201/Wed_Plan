const express = require('express')
const router = express.Router()
const supabase = require('../services/supabase')

router.get('/', async (req, res, next) => {
  try {
    const [
      { count: total_leads },
      { data: by_status },
      { data: by_source },
      { count: proposals_sent },
      { count: bookings },
      { data: monthly },
    ] = await Promise.all([
      supabase.from('leads').select('*', { count: 'exact', head: true }),
      supabase.from('leads').select('status'),
      supabase.from('leads').select('source'),
      supabase.from('proposals').select('*', { count: 'exact', head: true }).eq('status', 'sent'),
      supabase.from('leads').select('*', { count: 'exact', head: true }).eq('status', 'booked'),
      supabase.from('leads').select('received_at').order('received_at', { ascending: false }).limit(200),
    ])

    const statusMap = {}
    by_status?.forEach(r => { statusMap[r.status] = (statusMap[r.status] || 0) + 1 })

    const sourceMap = {}
    by_source?.forEach(r => { sourceMap[r.source] = (sourceMap[r.source] || 0) + 1 })

    const qualified = (statusMap['qualified'] || 0) + (statusMap['hot'] || 0) +
      (statusMap['proposal_ready'] || 0) + (statusMap['proposal_sent'] || 0) +
      (statusMap['negotiating'] || 0) + (statusMap['booked'] || 0)
    const conversion_rate = qualified > 0 ? Math.round((bookings / qualified) * 100) : 0

    // Monthly leads last 6 months
    const monthlyMap = {}
    monthly?.forEach(r => {
      const m = r.received_at?.slice(0, 7)
      if (m) monthlyMap[m] = (monthlyMap[m] || 0) + 1
    })

    res.json({
      success: true,
      data: {
        stats: {
          total_leads,
          proposals_sent,
          bookings,
          conversion_rate,
          status_breakdown: statusMap,
          source_breakdown: sourceMap,
          monthly_leads: Object.entries(monthlyMap).map(([month, count]) => ({ month, count })).slice(-6),
          time_saved_hours: Math.round((total_leads || 0) * 3.5),
        }
      }
    })
  } catch (err) { next(err) }
})

module.exports = router
