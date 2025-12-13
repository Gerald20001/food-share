import fs from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import pool from '../config/database.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

async function addBadgesAndRatings() {
  try {
    const schema = fs.readFileSync(join(__dirname, 'add_badges_and_ratings.sql'), 'utf8')
    await pool.query(schema)
    console.log('✅ Badges and ratings tables created successfully')
  } catch (error) {
    console.error('❌ Error creating badges and ratings tables:', error)
    process.exit(1)
  } finally {
    await pool.end()
  }
}

addBadgesAndRatings()

