import fs from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import pool from '../config/database.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

async function addMoreBadges() {
  try {
    const schema = fs.readFileSync(join(__dirname, 'add_more_badges.sql'), 'utf8')
    await pool.query(schema)
    console.log('✅ Additional badges added successfully')
  } catch (error) {
    console.error('❌ Error adding badges:', error)
    process.exit(1)
  } finally {
    await pool.end()
  }
}

addMoreBadges()

