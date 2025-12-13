import pool from '../config/database.js'
import dotenv from 'dotenv'

dotenv.config()

async function setAdmin() {
  try {
    const email = 'igorslobodan05@gmail.com'
    
    // First check if user exists
    const checkResult = await pool.query(
      'SELECT id, name, email, role FROM users WHERE email = $1',
      [email]
    )

    if (checkResult.rows.length === 0) {
      console.log(`❌ User with email ${email} not found`)
      process.exit(1)
    }

    const user = checkResult.rows[0]
    console.log(`📋 Current user info:`)
    console.log(`   ID: ${user.id}`)
    console.log(`   Name: ${user.name}`)
    console.log(`   Email: ${user.email}`)
    console.log(`   Current Role: ${user.role}`)

    // Update role to admin
    await pool.query(
      'UPDATE users SET role = $1 WHERE email = $2',
      ['admin', email]
    )

    console.log(`\n✅ User role updated to 'admin' successfully!`)
    console.log(`\n🔐 You can now access the admin panel at: http://localhost:5173/admin`)
  } catch (error) {
    console.error('❌ Error setting admin role:', error)
    process.exit(1)
  } finally {
    await pool.end()
  }
}

setAdmin()

