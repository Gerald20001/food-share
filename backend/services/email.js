import nodemailer from 'nodemailer'
import dotenv from 'dotenv'

dotenv.config()

// Create transporter (configure with your email service)
const smtpConfig = {
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true' || process.env.SMTP_PORT === '465',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  },
  connectionTimeout: 10000, // 10 seconds
  greetingTimeout: 10000,
  socketTimeout: 10000
}

// If using port 465, use secure connection
if (smtpConfig.port === 465) {
  smtpConfig.secure = true
}

const transporter = nodemailer.createTransport(smtpConfig)

// Verify connection on startup
if (process.env.SMTP_USER && process.env.SMTP_PASS) {
  transporter.verify((error, success) => {
    if (error) {
      console.log('❌ Email service verification failed:', error.message)
      console.log('📧 Email notifications may not work properly')
    } else {
      console.log('✅ Email service ready and verified')
    }
  })
} else {
  console.log('⚠️ Email service not configured (SMTP_USER or SMTP_PASS missing)')
  console.log('📧 Email notifications will be disabled')
}

export const sendEmail = async (to, subject, html, text = '') => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return { success: false, message: 'Email service not configured' }
  }

  try {
    const info = await transporter.sendMail({
      from: `"Food Share" <${process.env.SMTP_USER}>`,
      to,
      subject,
      text,
      html
    })

    console.log('📧 Email sent successfully:', info.messageId)
    return { success: true, messageId: info.messageId }
  } catch (error) {
    console.error('❌ Email error:', error.message)
    console.error('Error details:', {
      code: error.code,
      command: error.command,
      response: error.response
    })
    
    // Provide helpful error messages
    let errorMessage = error.message
    if (error.code === 'ETIMEDOUT' || error.code === 'ESOCKET') {
      errorMessage = 'Connection timeout. Check your internet connection and firewall settings. Try using port 465 instead of 587.'
    } else if (error.code === 'EAUTH') {
      errorMessage = 'Authentication failed. Check your SMTP_USER and SMTP_PASS. Make sure you\'re using App Password for Gmail.'
    }
    
    return { success: false, error: errorMessage, code: error.code }
  }
}

const escapeHtml = value => String(value)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;')

export const sendNotificationEmail = async (user, notification) => {
  const { title, message, link } = notification
  
  // Get base URL for links
  const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173'
  const fullLink = link ? (link.startsWith('http') ? link : `${baseUrl}${link}`) : baseUrl

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
        .container { max-width: 600px; margin: 20px auto; background: white; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px 30px; text-align: center; }
        .header h1 { margin: 0; font-size: 28px; }
        .content { padding: 30px; }
        .content h2 { color: #333; margin-top: 0; font-size: 24px; }
        .content p { color: #666; font-size: 16px; margin: 15px 0; }
        .button { display: inline-block; padding: 14px 30px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; font-weight: 600; }
        .button:hover { opacity: 0.9; }
        .footer { text-align: center; padding: 20px; background: #f9f9f9; color: #666; font-size: 12px; border-top: 1px solid #eee; }
        .footer p { margin: 5px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🍽️ Food Share</h1>
        </div>
        <div class="content">
          <h2>${escapeHtml(title)}</h2>
          <p>${escapeHtml(message)}</p>
          ${link ? `<a href="${escapeHtml(fullLink)}" class="button" style="color: white;">View Details</a>` : ''}
        </div>
        <div class="footer">
          <p>You're receiving this email because you're registered on Food Share platform.</p>
          <p>© ${new Date().getFullYear()} Food Share. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `

  return await sendEmail(user.email, title, html, message)
}

