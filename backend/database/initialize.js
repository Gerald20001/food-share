import { readFile } from 'node:fs/promises'

const scripts = [
  'schema.sql',
  'add_cover_image.sql',
  'add_reviews_table.sql',
  'add_notifications_and_admin.sql',
  'add_badges_and_ratings.sql',
  'add_more_badges.sql',
  'add_weight.sql'
]

export async function initializeDatabase(pool) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    for (const script of scripts) {
      await client.query(await readFile(new URL(script, import.meta.url), 'utf8'))
    }
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}
