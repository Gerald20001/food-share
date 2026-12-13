import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import EmbeddedPostgres from 'embedded-postgres'
import { initializeDatabase } from '../database/initialize.js'

// Both tests and the local demo own a disposable cluster. Never point them at
// an existing database, even if the developer has a populated .env file.
export async function startSandbox() {
  const host = '127.0.0.1'
  const probe = createServer().listen(0, host)
  await once(probe, 'listening')
  const { port } = probe.address()
  probe.close()
  const dir = await mkdtemp(join(tmpdir(), 'food-share-'))
  Object.assign(process.env, {
    DB_HOST: host, DB_PORT: String(port), DB_USER: 'postgres', DB_NAME: 'postgres',
    DB_PASSWORD: randomBytes(24).toString('hex'),
    JWT_SECRET: randomBytes(32).toString('hex'), JWT_EXPIRES_IN: '2h',
    UPLOAD_DIR: join(dir, 'uploads'),
    SMTP_USER: '', SMTP_PASS: '', VAPID_PRIVATE_KEY: '', VAPID_PUBLIC_KEY: ''
  })
  const db = new EmbeddedPostgres({
    databaseDir: join(dir, 'db'), port, user: 'postgres', password: process.env.DB_PASSWORD,
    authMethod: 'scram-sha-256', autoRehydrateSymlinks: true,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    postgresFlags: ['-h', host, '-c', 'timezone=UTC'],
    onLog: message => { if (/FATAL|ERROR/.test(message)) console.error(message) }
  })

  let pool, server, started = false
  async function close() {
    if (server?.listening) {
      server.close()
      await once(server, 'close')
    }
    await pool?.end()
    if (started) await db.stop()
    await rm(dir, { recursive: true, force: true, maxRetries: 5 })
  }

  try {
    await db.initialise()
    await db.start()
    started = true
    // Import after setting the environment because the app constructs its pool on import.
    pool = (await import('../config/database.js')).default
    await initializeDatabase(pool)
    const { default: app } = await import('../app.js')
    server = app.listen(0, host)
    await once(server, 'listening')
    return { pool, url: 'http://' + host + ':' + server.address().port, close }
  } catch (error) {
    await close()
    throw error
  }
}
