import test from 'node:test'
import assert from 'node:assert/strict'
import { createDemo } from '../src/demo/session.js'

function tab() {
  const data = new Map()
  return { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) }
}

const reserve = demo => demo.request('post', '/reservations', { announcementId: 'bread' })
const stats = demo => demo.request('get', '/public/stats').reservations

test('a pickup survives a refresh, stays in one tab and can be reset', () => {
  const storage = tab()
  const demo = createDemo(storage)
  const offers = demo.request('get', '/announcements', {}, { language: 'uk', search: 'хліб' })
  assert.equal(offers[0].weight_kg, 3.6)
  const { id } = reserve(demo)
  assert.throws(() => reserve(demo))
  const path = '/reservations/' + id
  assert.throws(() => demo.request('post', path + '/approve'))
  demo.selectRole('organization')
  const resumed = createDemo(storage)
  assert.equal(resumed.user.role, 'organization')
  assert.equal(resumed.stage, 'pending')
  assert.throws(() => resumed.request('post', path + '/complete'))
  resumed.request('post', path + '/approve')
  assert.equal(stats(resumed).recordedKg, null)
  resumed.request('post', path + '/complete')
  assert.throws(() => resumed.request('post', path + '/complete'))
  assert.deepEqual(stats(resumed), { completed: 1, recordedKg: 3.6 })
  assert.equal(stats(createDemo(tab())).completed, 0)
  const review = { reservation_id: id, rating: 5 }
  resumed.request('post', '/reviews', review)
  assert.throws(() => resumed.request('post', '/reviews', review))
  resumed.selectRole('volunteer')
  resumed.request('post', '/reviews', review)
  resumed.reset()
  assert.equal(createDemo(storage).stage, 'start')
  assert.equal(stats(resumed).recordedKg, null)
})

test('cancellation and rejection release the sample offer', () => {
  const demo = createDemo(tab())
  const first = reserve(demo)
  demo.request('delete', '/reservations/' + first.id)
  const second = reserve(demo)
  demo.selectRole('organization')
  demo.request('post', '/reservations/' + second.id + '/reject')
  assert.equal(demo.request('get', '/announcements/bread').status, 'active')
  assert.equal(demo.stage, 'start')
})

test('an organization can create, update and remove a sample offer', () => {
  const demo = createDemo(tab())
  const body = { titleEn: 'Pears', descriptionEn: 'Box', address: 'Example',
    category: 'fruits', expiryDate: '2099-10-02', weightKg: 2 }
  assert.throws(() => demo.request('post', '/announcements', body))
  demo.selectRole('organization')
  assert.throws(() => demo.request('post', '/announcements', { ...body, weightKg: -2 }))
  const { id } = demo.request('post', '/announcements', body)
  const path = '/announcements/' + id
  demo.request('put', path, { ...body, weightKg: null })
  assert.equal(demo.request('get', path).weightKg, null)
  demo.request('delete', path)
  assert.equal(demo.request('get', '/announcements', {}, { category: 'fruits' }).length, 0)
})

test('removing a sample offer also removes its bookings, as with the database cascade', () => {
  const demo = createDemo(tab())
  reserve(demo)
  demo.selectRole('organization')
  demo.request('delete', '/announcements/bread')
  assert.deepEqual(demo.request('get', '/reservations/organization'), [])
  demo.reset()
  assert.equal(demo.request('get', '/announcements/bread').status, 'active')
})
