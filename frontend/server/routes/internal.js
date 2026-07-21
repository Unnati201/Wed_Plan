const express = require('express')
const router = express.Router()
const { sendWhatsApp } = require('../services/twilio')
const nodemailer = require('nodemailer')

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: +process.env.SMTP_PORT || 587,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
})

router.post('/send-whatsapp', async (req, res) => {
  try {
    const { phone, message } = req.body
    await sendWhatsApp(phone, message)
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

router.post('/send-email', async (req, res) => {
  try {
    const { to_email, subject, body } = req.body
    await transporter.sendMail({ from: process.env.EMAIL_FROM, to: to_email, subject, html: body })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

module.exports = router
