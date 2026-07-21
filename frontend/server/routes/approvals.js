const express = require('express')
const router = express.Router()
const supabase = require('../services/supabase')
const { sendWhatsApp } = require('../services/twilio')

router.get('/', async (req, res, next) => {
  try {
    const status = req.query.status || 'pending'
    const { data, error } = await supabase.from('approvals').select('*, leads(sender_name,sender_phone,sender_email,status)')
      .eq('status', status).order('requested_at', { ascending: false })
    if (error) throw error
    res.json({ success: true, data: { approvals: data } })
  } catch (err) { next(err) }
})

router.post('/:id/approve', async (req, res, next) => {
  try {
    const { id } = req.params
    const { data: approval, error } = await supabase.from('approvals')
      .update({ status: 'approved', resolved_at: new Date().toISOString() })
      .eq('approval_id', id).select('*, leads(*)').single()
    if (error) throw error

    // Execute the approved action
    if (approval.action_type === 'send_proposal') {
      const { proposal_id } = approval.action_payload
      await supabase.from('proposals').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('proposal_id', proposal_id)
      await supabase.from('leads').update({ status: 'proposal_sent' }).eq('lead_id', approval.lead_id)
      if (approval.leads?.sender_phone) {
        await sendWhatsApp(approval.leads.sender_phone,
          '🎉 Your personalized wedding proposal is ready! Our coordinator has reviewed it and will share the detailed PDF shortly. Feel free to ask any questions!'
        ).catch(console.error)
      }
    }
    if (approval.action_type === 'confirm_booking') {
      const { vendor_id, wedding_date } = approval.action_payload
      await supabase.from('vendor_availability').update({ status: 'confirmed' })
        .eq('vendor_id', vendor_id).eq('wedding_date', wedding_date)
    }

    await supabase.from('lead_events').insert({
      lead_id: approval.lead_id, event_type: 'approval_granted',
      description: `Coordinator approved: ${approval.action_type}`, actor: 'coordinator',
    })
    res.json({ success: true, data: { approval } })
  } catch (err) { next(err) }
})

router.post('/:id/reject', async (req, res, next) => {
  try {
    const { id } = req.params
    const { data: approval, error } = await supabase.from('approvals')
      .update({ status: 'rejected', resolved_at: new Date().toISOString() })
      .eq('approval_id', id).select().single()
    if (error) throw error
    await supabase.from('lead_events').insert({
      lead_id: approval.lead_id, event_type: 'approval_rejected',
      description: `Coordinator rejected: ${approval.action_type}`, actor: 'coordinator',
    })
    res.json({ success: true, data: { approval } })
  } catch (err) { next(err) }
})

module.exports = router
