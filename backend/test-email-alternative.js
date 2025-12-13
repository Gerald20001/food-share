import dotenv from 'dotenv'
import nodemailer from 'nodemailer'

dotenv.config()

async function testEmailAlternative() {
  console.log('Testing alternative email configurations...\n')
  
  const email = process.env.SMTP_USER
  if (!email) {
    console.log('❌ SMTP_USER not set')
    return
  }

  // Test configuration 1: Port 587 with STARTTLS
  console.log('Test 1: Port 587 with STARTTLS...')
  try {
    const transporter1 = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      },
      tls: {
        rejectUnauthorized: false,
        ciphers: 'SSLv3'
      },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 15000
    })

    await transporter1.verify()
    console.log('✅ Port 587 works!')
    
    const result1 = await transporter1.sendMail({
      from: `"Food Share" <${email}>`,
      to: email,
      subject: 'Test Email - Port 587',
      html: '<h1>Test Email</h1><p>Port 587 works!</p>'
    })
    console.log('✅ Email sent via port 587:', result1.messageId)
    transporter1.close()
  } catch (error) {
    console.log('❌ Port 587 failed:', error.message)
  }

  console.log('\nTest 2: Port 465 with SSL...')
  try {
    const transporter2 = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      },
      tls: {
        rejectUnauthorized: false
      },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 15000
    })

    await transporter2.verify()
    console.log('✅ Port 465 works!')
    
    const result2 = await transporter2.sendMail({
      from: `"Food Share" <${email}>`,
      to: email,
      subject: 'Test Email - Port 465',
      html: '<h1>Test Email</h1><p>Port 465 works!</p>'
    })
    console.log('✅ Email sent via port 465:', result2.messageId)
    transporter2.close()
  } catch (error) {
    console.log('❌ Port 465 failed:', error.message)
  }

  console.log('\nTest 3: Using OAuth2 (if configured)...')
  // This would require OAuth2 setup
  console.log('⚠️ OAuth2 not configured in this test')
}

testEmailAlternative()

