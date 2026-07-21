const express = require('express')
const router = express.Router()
const supabase = require('../services/supabase')

router.get('/', async (req, res, next) => {
  try {
    const { status, source, page = 1, limit = 20 } = req.query
    const from = (page - 1) * limit
    let q = supabase.from('leads').select('*, lead_profiles(*)', { count: 'exact' })
      .order('received_at', { ascending: false }).range(from, from + limit - 1)
    if (status) q = q.eq('status', status)
    if (source) q = q.eq('source', source)
    const { data, count, error } = await q
    if (error) throw error
    res.json({ success: true, data: { leads: data, total: count, page: +page, limit: +limit } })
  } catch (err) { next(err) }
})

router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params
    const [lead, profile, proposals, events, agentState] = await Promise.all([
      supabase.from('leads').select('*').eq('lead_id', id).single(),
      supabase.from('lead_profiles').select('*').eq('lead_id', id).single(),
      supabase.from('proposals').select('*').eq('lead_id', id).order('version', { ascending: false }),
      supabase.from('lead_events').select('*').eq('lead_id', id).order('created_at', { ascending: true }),
      supabase.from('agent_states').select('state_json').eq('lead_id', id).single(),
    ])
    const leadData = lead.data
      ? { ...lead.data, state_json: agentState.data?.state_json || {} }
      : null
    res.json({ success: true, data: {
      lead: leadData, profile: profile.data,
      proposals: proposals.data, events: events.data,
    }})
  } catch (err) { next(err) }
})

router.patch('/:id/status', async (req, res, next) => {
  try {
    const { id } = req.params
    const { status } = req.body
    const { data, error } = await supabase.from('leads').update({ status }).eq('lead_id', id).select().single()
    if (error) throw error
    await supabase.from('lead_events').insert({ lead_id: id, event_type: 'status_change', description: `Status changed to ${status}`, actor: 'coordinator' })
    res.json({ success: true, data: { lead: data } })
  } catch (err) { next(err) }
})

router.post('/:id/feedback', async (req, res, next) => {
  try {
    const { id } = req.params
    const { rating, comment, target_type, target_id } = req.body
    await supabase.from('feedback').insert({ lead_id: id, rating, comment, target_type, target_id })
    res.json({ success: true })
  } catch (err) { next(err) }
})

module.exports = router
