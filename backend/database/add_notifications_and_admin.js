import fs from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import pool from '../config/database.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

async function addNotificationsAndAdmin() {
  try {
    const schema = fs.readFileSync(join(__dirname, 'add_notifications_and_admin.sql'), 'utf8')
    await pool.query(schema)
    console.log('✅ Notifications and admin tables created successfully')
  } catch (error) {
    console.error('❌ Error creating notifications and admin tables:', error)
    process.exit(1)
  } finally {
    await pool.end()
  }
}

addNotificationsAndAdmin()

