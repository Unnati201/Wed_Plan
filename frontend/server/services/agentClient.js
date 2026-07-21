const axios = require('axios')

const AGENT_URL = process.env.AGENT_SERVICE_URL || 'http://localhost:8001'

async function processInquiry({ lead_id, inquiry_text, sender_info, source, conversation_history = [] }) {
  const { data } = await axios.post(`${AGENT_URL}/process-inquiry`, {
    lead_id, inquiry_text, sender_info, source, conversation_history
  }, { timeout: 60000 })
  return data.data
}

async function embedVendors(vendors) {
  const { data } = await axios.post(`${AGENT_URL}/embed-vendors`, { vendors }, { timeout: 30000 })
  return data.data
}

module.exports = { processInquiry, embedVendors }
