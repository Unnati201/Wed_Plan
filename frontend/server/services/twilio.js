const twilio = require('twilio')

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)

async function sendWhatsApp(to, message) {
  const phone = to.startsWith('whatsapp:') ? to : `whatsapp:${to}`
  const msg = await client.messages.create({
    from: process.env.TWILIO_WHATSAPP_FROM,
    to: phone,
    body: message,
  })
  return msg.sid
}

module.exports = { sendWhatsApp }
