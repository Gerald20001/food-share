import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { initializeDatabase } from '../database/initialize.js'
import { startSandbox } from '../dev/sandbox.js'

let sandbox, org, otherOrg, volunteer, otherVolunteer

async function request(path, { token, body, method = body ? 'POST' : 'GET', status = 200 } = {}) {
  const response = await fetch(sandbox.url + '/api' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: 'Bearer ' + token })
    },
    body: JSON.stringify(body)
  })
  const data = await response.json()
  assert.equal(response.status, status, method + ' ' + path + ' ' + (data.message || ''))
  return data
}

function register(role, name) {
  return request('/auth/register', {
    body: { name, role, email: name + '@example.org', password: 'test-password', phone: '123', address: 'private' },
    status: 201
  })
}

before(async () => {
  sandbox = await startSandbox()
  org = await register('organization', 'bakery')
  otherOrg = await register('organization', 'market')
  volunteer = await register('volunteer', 'first')
  otherVolunteer = await register('volunteer', 'second')
})
after(async () => sandbox?.close())

function publish(overrides = {}, token = org.token, status = 201) {
  return request('/announcements', {
    token, status,
    body: {
      titleEn: 'Bread', titleUk: 'Хліб', descriptionEn: 'Two loaves',
      category: 'bakery', address: 'Sample pickup', expiryDate: '2099-01-01', ...overrides
    }
  })
}

function reserve(announcementId, user = volunteer, status = 201) {
  return request('/reservations', { token: user.token, body: { announcementId, message: null }, status })
}

function change(id, action, user = org, status = 200) {
  const cancel = action === 'cancel'
  return request('/reservations/' + id + (cancel ? '' : '/' + action), {
    token: user.token, status, method: cancel ? 'DELETE' : 'POST'
  })
}

test('setup can run again without losing accounts or duplicating badges', async () => {
  await initializeDatabase(sandbox.pool)
  const badges = await sandbox.pool.query('SELECT code FROM badges')
  assert.equal(badges.rowCount, 20)
  const login = await request('/auth/login', { body: { email: org.user.email, password: 'test-password' } })
  assert.equal(login.user.id, org.user.id)
})

test('anonymous and unrelated users cannot read private contact fields', async () => {
  const path = '/users/' + volunteer.user.id
  for (const token of [undefined, otherVolunteer.token]) {
    const profile = await request(path, { token })
    for (const key of ['email', 'phone', 'address', 'password_hash']) assert.ok(!(key in profile))
  }
  assert.equal((await request(path, { token: volunteer.token })).email, volunteer.user.email)
})

test('publication, reservation and approval enforce roles and ownership', async () => {
  await request('/reservations/organization', { status: 401 })
  await publish({}, volunteer.token, 403)
  const { id } = await publish()
  await reserve(id, org, 403)
  const booking = await reserve(id)
  await change(booking.id, 'approve', otherOrg, 403)
  await change(booking.id, 'approve', volunteer, 403)
  await change(booking.id, 'cancel', otherVolunteer, 403)
  await request('/announcements/' + id, { token: org.token, method: 'PUT', body: { status: 'active' }, status: 400 })
  await change(booking.id, 'cancel', volunteer)
  assert.equal((await request('/announcements/' + id)).status, 'active')
})

test('only one concurrent request can claim a listing, rejection releases it', async () => {
  const { id } = await publish()
  const responses = await Promise.all([volunteer, otherVolunteer].map(user =>
    fetch(sandbox.url + '/api/reservations', {
      method: 'POST', headers: { Authorization: 'Bearer ' + user.token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ announcementId: id })
    })
  ))
  assert.deepEqual(responses.map(r => r.status).sort(), [201, 409])
  const booking = await responses.find(r => r.ok).json()
  await change(booking.id, 'reject')
  await reserve(id)
  await change(booking.id, 'approve', org, 409)
  assert.equal((await request('/announcements/' + id)).status, 'reserved')
})

test('expired listings cannot be claimed and are excluded from discovery', async () => {
  await publish({ expiryDate: '2000-01-01' }, org.token, 400)
  const { id } = await publish()
  await sandbox.pool.query("UPDATE announcements SET expiry_date = CURRENT_DATE - 1 WHERE id = $1", [id])
  assert.ok(!(await request('/announcements?status=active')).some(item => item.id === id))
  await reserve(id, volunteer, 409)
})

test('bilingual pickup, notifications, completion totals and participant reviews', async () => {
  const { id } = await publish()
  const listing = await request('/announcements/' + id + '?language=uk')
  assert.equal(listing.title, 'Хліб')
  assert.equal(listing.titleEn, 'Bread')
  assert.equal(listing.titleUk, 'Хліб')
  assert.equal(listing.expiryDate, '2099-01-01')
  const booking = await reserve(id)
  const review = { reservation_id: booking.id, rating: 5, comment: null }
  const stats = () => request('/public/stats')
  const before = (await stats()).reservations.completed
  await change(booking.id, 'complete', org, 409)
  await request('/reviews', { token: volunteer.token, body: review, status: 400 })
  await change(booking.id, 'approve')
  await change(booking.id, 'reject', org, 409)
  await change(booking.id, 'complete')
  await change(booking.id, 'complete', org, 409)
  assert.equal((await request('/announcements/' + id)).status, 'completed')
  const totals = (await stats()).reservations
  assert.equal(totals.completed, before + 1)
  assert.equal(totals.total_completed, totals.completed)
  const bookings = await request('/reservations/volunteer?language=uk', { token: volunteer.token })
  assert.equal(bookings.find(item => item.id === booking.id).announcement.title, 'Хліб')
  const { notifications } = await request('/notifications', { token: volunteer.token })
  assert.ok(notifications.some(n => n.type === 'reservation_completed'))
  await request('/reviews', { token: otherVolunteer.token, body: review, status: 403 })
  await request('/reviews', { token: volunteer.token, body: review })
  await request('/reviews', { token: volunteer.token, body: review, status: 400 })
})

test('only completed pickups with a declared weight contribute a fixed amount', async () => {
  const weight = async () => (await request('/public/stats')).reservations.recordedKg
  assert.equal(await weight(), null)
  for (const weightKg of [-1, 0, 1.1234, 1000000, 'NaN', [3]]) {
    await publish({ weightKg }, org.token, 400)
  }
  const { id } = await publish({ weightKg: 3.6 })
  const update = (body, status = 200) => request('/announcements/' + id, {
    method: 'PUT', token: org.token, body, status
  })
  await update({ weightKg: 0 }, 400)
  await update({ weightKg: null })
  assert.equal((await request('/announcements/' + id)).weightKg, null)
  await update({ weightKg: 3.625 })
  await update({ titleEn: 'Loaves' })
  assert.equal((await request('/announcements/' + id)).weightKg, 3.625)
  const booking = await reserve(id)
  await change(booking.id, 'approve')
  assert.equal(await weight(), null)
  await change(booking.id, 'complete')
  await update({ weightKg: 42 })
  assert.equal(await weight(), 3.625)
})
