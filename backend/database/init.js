import pool from '../config/database.js'
import { initializeDatabase } from './initialize.js'

try {
  await initializeDatabase(pool)
  console.log('Food Share schema is ready')
} catch (error) {
  console.error('Database setup failed:', error)
  process.exitCode = 1
} finally {
  await pool.end()
}
