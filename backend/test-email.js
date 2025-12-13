import dotenv from 'dotenv'
import { sendEmail } from './services/email.js'

dotenv.config()

async function testEmail() {
  console.log('Testing email configuration...')
  console.log('SMTP_USER:', process.env.SMTP_USER ? 'Set' : 'Not set')
  console.log('SMTP_PASS:', process.env.SMTP_PASS ? 'Set' : 'Not set')
  console.log('SMTP_HOST:', process.env.SMTP_HOST || 'smtp.gmail.com')
  console.log('SMTP_PORT:', process.env.SMTP_PORT || '587')
  
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log('\n❌ SMTP credentials not configured!')
    console.log('Please add SMTP_USER and SMTP_PASS to backend/.env')
    process.exit(1)
  }

  const testEmail = process.env.SMTP_USER
  console.log(`\nSending test email to ${testEmail}...`)
  
  const result = await sendEmail(
    testEmail,
    'Test Email from Food Share',
    '<h1>Test Email</h1><p>If you receive this, email notifications are working!</p>',
    'Test Email - If you receive this, email notifications are working!'
  )

  if (result.success) {
    console.log('✅ Test email sent successfully!')
    console.log('Message ID:', result.messageId)
  } else {
    console.log('❌ Failed to send test email')
    console.log('Error:', result.error || result.message)
  }
}

testEmail()

