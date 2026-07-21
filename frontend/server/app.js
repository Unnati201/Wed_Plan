const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')

const webhookRoutes = require('./routes/webhooks')
const leadsRoutes = require('./routes/leads')
const vendorsRoutes = require('./routes/vendors')
const approvalsRoutes = require('./routes/approvals')
const analyticsRoutes = require('./routes/analytics')
const internalRoutes = require('./routes/internal')
const errorHandler = require('./middleware/errorHandler')

function createApp() {
  const app = express()
  app.use(cors({ origin: '*' }))
  app.use(helmet({ contentSecurityPolicy: false }))
  app.use(morgan('dev'))
  app.use(express.json())
  app.use(express.urlencoded({ extended: true }))

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }))
  app.use('/webhook', webhookRoutes)
  app.use('/internal', internalRoutes)
  app.use('/api/leads', leadsRoutes)
  app.use('/api/vendors', vendorsRoutes)
  app.use('/api/approvals', approvalsRoutes)
  app.use('/api/analytics', analyticsRoutes)
  app.use(errorHandler)

  return app
}

module.exports = createApp
