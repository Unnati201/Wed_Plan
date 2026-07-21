const axios = require('axios')
const twilio = require('twilio')

// Background function — Netlify runs this for up to 15 minutes.
// Called by the /webhook/whatsapp route so Twilio gets a reply instantly.
exports.handler = async (event) => {
  const { lead_id, inquiry_text, sender_info, source, conversation_history = [] } = JSON.parse(event.body || '{}')

  try {
    const { data } = await axios.post(
      `${process.env.AGENT_SERVICE_URL}/process-inquiry`,
      { lead_id, inquiry_text, sender_info, source, conversation_history },
      { timeout: 120000 }
    )

    const result = data?.data
    const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)

    for (const action of result?.actions || []) {
      if (action.type === 'send_whatsapp' && action.payload?.message && action.payload?.phone) {
        const to = action.payload.phone.startsWith('whatsapp:')
          ? action.payload.phone
          : `whatsapp:${action.payload.phone}`
        await client.messages.create({
          from: process.env.TWILIO_WHATSAPP_FROM,
          to,
          body: action.payload.message,
        }).catch(console.error)
      }
    }
  } catch (err) {
    console.error('[process-bg]', err.message)
  }
}
