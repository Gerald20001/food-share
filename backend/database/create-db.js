import pkg from 'pg'
import dotenv from 'dotenv'

dotenv.config()

const { Client } = pkg

async function createDatabase() {
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: 'postgres', // Connect to default postgres database
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres'
  })

  try {
    await client.connect()
    console.log('Connected to PostgreSQL')

    // Check if database exists
    const checkResult = await client.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [process.env.DB_NAME || 'foodshare']
    )

    if (checkResult.rows.length === 0) {
      // Create database
      await client.query(`CREATE DATABASE ${process.env.DB_NAME || 'foodshare'}`)
      console.log(`✅ Database "${process.env.DB_NAME || 'foodshare'}" created successfully`)
    } else {
      console.log(`✅ Database "${process.env.DB_NAME || 'foodshare'}" already exists`)
    }

    await client.end()
  } catch (error) {
    console.error('❌ Error creating database:', error.message)
    process.exit(1)
  }
}

createDatabase()

