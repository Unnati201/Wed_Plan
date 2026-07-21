const serverless = require('serverless-http')
const createApp = require('../../server/app')

const app = createApp()
module.exports.handler = serverless(app)
