import { transitions, validWeight } from '../../shared/pickup.js'

const key = 'food-share:showcase:v1'
const people = {
  organization: { id: 'bakery', role: 'organization', name: 'Demo Bakery' },
  volunteer: { id: 'volunteer', role: 'volunteer', name: 'Alex · Demo', email: 'alex@example.org' }
}

const date = (offset = 0) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)
const now = () => new Date().toISOString()

function fresh() {
  return {
    day: date(), role: 'volunteer', sequence: 1, bookings: [],
    offers: [{
      id: 'bread', status: 'active', titleEn: 'Six loaves of sourdough', titleUk: 'Шість хлібин на заквасці',
      descriptionEn: 'Six loaves from the morning bake. Bring a bag to the bakery counter. Contains wheat.',
      descriptionUk: 'Шість хлібин із ранкової випічки. Візьміть торбинку та підійдіть до прилавка. Містить пшеницю.',
      address: 'Demo Bakery · Київ', category: 'bakery', latitude: 50.4501, longitude: 30.5234,
      expiryDate: date(2), weightKg: 3.6, image: '/bread.svg', createdAt: now()
    }]
  }
}

function check(condition, message = 'This action is unavailable in the demo') {
  if (!condition) throw new Error(message)
}

// No network or shared accounts. The adapter implements only the public walkthrough.
export function createDemo(storage, onChange = () => {}) {
  let state
  try { state = JSON.parse(storage.getItem(key)) } catch { /* Private browsing */ }
  if (state?.day !== date()) state = fresh()

  function save() {
    try { storage.setItem(key, JSON.stringify(state)) } catch { /* Keep the in-memory session */ }
    onChange()
  }

  function request(method, path, body = {}, params = {}) {
    const [resource, id, action] = path.slice(1).split('/')
    const { role, offers, bookings } = state
    const org = people.organization
    const active = item => item.status === 'active' && item.expiryDate >= date()
    const localize = item => ({
      ...item, organization: org, organization_id: org.id, organization_name: org.name,
      title: params.language === 'uk' && item.titleUk || item.titleEn,
      description: params.language === 'uk' && item.descriptionUk || item.descriptionEn,
      expiry_date: item.expiryDate, image_url: item.image, created_at: item.createdAt,
      weight_kg: item.weightKg
    })

    if (method === 'get' && path === '/public/stats') {
      const done = bookings.filter(b => b.status === 'completed')
      const weighed = done.filter(b => b.collectedKg != null)
      return {
        users: { organizations: 1 }, announcements: { active: offers.filter(active).length },
        reservations: {
          completed: done.length,
          recordedKg: weighed.length ? weighed.reduce((sum, b) => sum + Math.round(b.collectedKg * 1000), 0) / 1000 : null
        },
        chartData: [], chartLabels: []
      }
    }

    if (resource === 'announcements') {
      const offer = offers.find(o => o.id === id)
      if (id) check(offer, 'Offer unavailable')
      if (method === 'get') {
        if (id) return localize(offer)
        const matches = (value, term) => !term || value.toLowerCase().includes(term.toLowerCase())
        return offers.filter(o => !params.status || active(o)).map(localize).filter(o =>
          (!params.category || params.category === o.category) &&
          (matches(o.title, params.search) || matches(o.description, params.search)) && matches(o.address, params.address))
      }
      check(role === 'organization')
      if (method === 'delete') {
        check(offer)
        state.bookings = bookings.filter(b => b.announcementId !== id)
        state.offers = offers.filter(o => o !== offer)
      } else {
        check(method === 'post' && !id || method === 'put' && offer)
        check(body.titleEn && body.address && body.descriptionEn && body.expiryDate >= date())
        check(validWeight(body.weightKg), 'Enter a positive weight in kg with up to three decimal places')
        const item = offer || { id: String(state.sequence++), status: 'active', createdAt: now(), image: '/food.svg' }
        for (const field of ['titleEn', 'titleUk', 'descriptionEn', 'descriptionUk', 'address', 'category',
          'latitude', 'longitude', 'expiryDate']) item[field] = body[field]
        item.weightKg = body.weightKg == null ? null : Number(body.weightKg)
        if (!offer) offers.unshift(item)
        save()
        return { id: item.id }
      }
    } else if (resource === 'reservations' && method === 'get') {
      check(id === role)
      return bookings.map(({ reviews, ...b }) => ({
        ...b, reviewed: !!reviews[role], organization: org, volunteer: people.volunteer,
        announcement: localize(offers.find(o => o.id === b.announcementId))
      }))
    } else if (path === '/reservations' && method === 'post') {
      const offer = offers.find(o => o.id === body.announcementId)
      check(role === 'volunteer' && offer && active(offer), 'Offer unavailable')
      offer.status = 'reserved'
      const booking = {
        id: String(state.sequence++), announcementId: offer.id, message: body.message,
        status: 'pending', requestedAt: now(), reviews: {}
      }
      bookings.unshift(booking)
      save()
      return { id: booking.id }
    } else if (resource === 'reservations') {
      const cancel = method === 'delete' && !action
      check(cancel ? role === 'volunteer' : method === 'post' && role === 'organization' && action !== 'cancel')
      const rule = transitions[cancel ? 'cancel' : action]
      const booking = bookings.find(b => b.id === id)
      check(booking && rule && booking.status === rule.from)
      const offer = offers.find(o => o.id === booking.announcementId)
      if (action === 'approve') check(offer.expiryDate >= date())
      if (action === 'complete') booking.collectedKg = offer.weightKg
      booking.status = rule.to
      booking[rule.to + 'At'] = now()
      offer.status = rule.listingStatus
    } else if (path === '/reviews' && method === 'post') {
      const booking = bookings.find(b => b.id === body.reservation_id)
      check(booking?.status === 'completed' && !booking.reviews[role] && [1, 2, 3, 4, 5].includes(body.rating))
      booking.reviews[role] = { rating: body.rating, comment: body.comment }
    } else {
      throw new Error('Unavailable in demo mode')
    }
    save()
    return {}
  }

  return {
    request,
    get user() { return people[state.role] },
    get stage() {
      return ['pending', 'approved', 'completed'].find(status => state.bookings.some(b => b.status === status)) || 'start'
    },
    selectRole(role) {
      check(Object.hasOwn(people, role))
      state.role = role
      save()
    },
    reset() { state = fresh(); save() }
  }
}
