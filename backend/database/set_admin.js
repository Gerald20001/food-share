import pool from '../config/database.js'

const email = process.argv[2]
try {
  if (!email) throw new Error('Usage: node database/set_admin.js <account-email>')
  const result = await pool.query("UPDATE users SET role = 'admin' WHERE email = $1", [email])
  if (!result.rowCount) throw new Error('Account not found')
  console.log('Account promoted to admin')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await pool.end()
}
