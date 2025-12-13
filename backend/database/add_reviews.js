import fs from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import pool from '../config/database.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

async function addReviewsTable() {
  try {
    const sql = fs.readFileSync(join(__dirname, 'add_reviews_table.sql'), 'utf8')
    await pool.query(sql)
    console.log('✅ Reviews table created successfully')
    process.exit(0)
  } catch (error) {
    console.error('❌ Error creating reviews table:', error)
    process.exit(1)
  }
}

addReviewsTable()

