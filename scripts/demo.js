import { randomBytes } from 'node:crypto'
import { createServer } from 'vite'
import { startSandbox } from '../backend/dev/sandbox.js'

const sandbox = await startSandbox()
let vite

async function close() {
  await vite?.close()
  await sandbox.close()
}

try {
  const password = randomBytes(18).toString('hex')
  for (const role of ['organization', 'volunteer']) {
    const response = await fetch(sandbox.url + '/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role, password, email: role + '@example.org',
        name: role === 'organization' ? 'Demo Bakery' : 'Demo Volunteer'
      })
    })
    if (!response.ok) throw new Error('Unable to initialize demo accounts')
  }
  await sandbox.pool.query(`
    INSERT INTO announcements
      (organization_id, title_en, title_uk, description_en, description_uk, category,
       address, latitude, longitude, expiry_date, image_url, weight_kg)
    SELECT id, 'Six loaves of sourdough', 'Шість буханців хліба на заквасці',
      'Sample pickup only. Request the whole batch, then switch to the organization to approve it.',
      'Навчальний приклад. Забронюйте всю партію, потім перейдіть до ролі організації та схваліть запит.',
      'bakery', 'Demo Bakery · Київ', 50.4501, 30.5234, CURRENT_DATE + 2, '/bread.svg', 3.6
    FROM users WHERE role = 'organization'
  `)

  // Only this local Vite instance receives the disposable sign-in credentials.
  vite = await createServer({
    define: {
      'import.meta.env.VITE_API_URL': JSON.stringify('/api'),
      'import.meta.env.VITE_DEMO_INSTANCE': JSON.stringify(randomBytes(12).toString('hex')),
      'import.meta.env.VITE_DEMO_PASSWORD': JSON.stringify(password)
    },
    server: {
      host: '127.0.0.1', port: 5174, strictPort: true,
      proxy: { '/api': sandbox.url, '/uploads': sandbox.url }
    }
  })
  await vite.listen()
  vite.printUrls()
  process.once('SIGINT', close)
  process.once('SIGTERM', close)
} catch (error) {
  await close()
  throw error
}
