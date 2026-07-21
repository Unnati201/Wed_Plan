const express = require('express')
const router = express.Router()
const supabase = require('../services/supabase')
const { processInquiry } = require('../services/agentClient')
const { sendWhatsApp } = require('../services/twilio')

async function createLead(source, name, phone, email, message) {
  // Deduplicate: same phone/email within last 24 h
  if (phone) {
    const since = new Date(Date.now() - 86400000).toISOString()
    const { data } = await supabase.from('leads').select('lead_id')
      .eq('sender_phone', phone).gte('received_at', since).limit(1)
    if (data?.length) return data[0].lead_id
  }
  const { data, error } = await supabase.from('leads').insert({
    source, sender_name: name, sender_phone: phone,
    sender_email: email, raw_message: message,
  }).select().single()
  if (error) throw error
  return data.lead_id
}

async function processAndSend(lead_id, inquiry_text, sender_info, source, history) {
  try {
    const result = await processInquiry({ lead_id, inquiry_text, sender_info, source, conversation_history: history })

    // Build updated conversation and persist to agent_states so next turn has history
    const aiReply = result?.next_message || ''
    const updatedMessages = [
      ...history,
      { role: 'user', content: inquiry_text, timestamp: new Date().toISOString() },
      ...(aiReply ? [{ role: 'assistant', content: aiReply, timestamp: new Date().toISOString() }] : []),
    ]
    try {
      const { error: saveErr } = await supabase.from('agent_states').upsert(
        { lead_id, state_json: { messages: updatedMessages }, current_phase: result?.phase || 'intake' },
        { onConflict: 'lead_id' }
      )
      if (saveErr) console.error('[agent_states save]', saveErr.message)
    } catch (e) {
      console.error('[agent_states save]', e.message)
    }

    // Send WhatsApp reply
    for (const action of result?.actions || []) {
      if (action.type === 'send_whatsapp' && action.payload?.message) {
        const phone = action.payload.phone || sender_info?.phone
        if (phone) await sendWhatsApp(phone, action.payload.message).catch(console.error)
      }
    }
  } catch (err) {
    console.error('[processAndSend]', err.message)
  }
}

// WhatsApp webhook (Twilio) — must reply within 15 s
router.post('/whatsapp', async (req, res) => {
  try {
    const { From, Body, ProfileName } = req.body
    const phone = From?.replace('whatsapp:', '')
    const lead_id = await createLead('whatsapp', ProfileName || 'Unknown', phone, null, Body)

    const { data: stateRow } = await supabase.from('agent_states')
      .select('state_json').eq('lead_id', lead_id).single()
    const history = stateRow?.state_json?.messages || []

    const payload = JSON.stringify({
      lead_id, inquiry_text: Body,
      sender_info: { name: ProfileName, phone },
      source: 'whatsapp', conversation_history: history,
    })

    if (process.env.NETLIFY && process.env.URL) {
      // Production: trigger Netlify Background Function (returns 202 immediately)
      fetch(`${process.env.URL}/.netlify/functions/process-bg-background`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      }).catch(console.error)
    } else {
      // Local dev: process after replying (standalone Express keeps running)
      setImmediate(() => processAndSend(lead_id, Body, { name: ProfileName, phone }, 'whatsapp', history))
    }

    // Reply to Twilio immediately — no waiting for agent
    res.status(200).send('<Response></Response>')
  } catch (err) {
    console.error(err)
    res.status(200).send('<Response></Response>')
  }
})

// Email webhook
router.post('/email', async (req, res) => {
  try {
    const { name, email, message } = req.body
    const lead_id = await createLead('email', name, null, email, message)
    res.json({ success: true })
    setImmediate(() => processAndSend(lead_id, message, { name, email }, 'email', []))
  } catch (err) {
    console.error(err)
    res.status(500).json({ success: false, error: err.message })
  }
})

// Website contact form
router.post('/form', async (req, res) => {
  try {
    const { name, phone, email, message } = req.body
    const lead_id = await createLead('website', name, phone, email, message)
    res.json({ success: true })
    setImmediate(() => processAndSend(lead_id, message, { name, phone, email }, 'website', []))
  } catch (err) {
    console.error(err)
    res.status(500).json({ success: false, error: err.message })
  }
})

module.exports = router
