import { transitions } from '../../shared/pickup.js'
import express from 'express'
import { body, validationResult } from 'express-validator'
import pool from '../config/database.js'
import { notifyReservationRequested, notifyReservationUpdate } from '../services/notifications.js'
import { authenticate, requireRole } from '../middleware/auth.js'

const router = express.Router()

// Get all reservations (for organizations - their announcements' reservations)
router.get('/organization', authenticate, requireRole(['organization']), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        r.id,
        r.announcement_id,
        r.volunteer_id,
        r.status,
        r.message,
        r.requested_at,
        r.approved_at,
        r.completed_at,
        CASE WHEN $2 = 'uk' THEN COALESCE(a.title_uk, a.title_en) ELSE a.title_en END as announcement_title,
        a.image_url as announcement_image,
        a.address as announcement_address,
        u.name as volunteer_name,
        u.email as volunteer_email,
        u.avatar_url as volunteer_avatar,
        u.phone as volunteer_phone
      FROM reservations r
      JOIN announcements a ON r.announcement_id = a.id
      JOIN users u ON r.volunteer_id = u.id
      WHERE a.organization_id = $1
      ORDER BY r.requested_at DESC`,
      [req.user.id, req.query.language || 'en']
    )

    const reservations = result.rows.map(row => ({
      id: row.id,
      announcementId: row.announcement_id,
      volunteer: {
        id: row.volunteer_id,
        name: row.volunteer_name,
        email: row.volunteer_email,
        avatar: row.volunteer_avatar,
        phone: row.volunteer_phone
      },
      status: row.status,
      message: row.message,
      requestedAt: row.requested_at,
      approvedAt: row.approved_at,
      completedAt: row.completed_at,
      announcement: {
        title: row.announcement_title,
        image: row.announcement_image,
        address: row.announcement_address
      }
    }))

    res.json(reservations)
  } catch (error) {
    console.error('Get reservations error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Get volunteer's bookings
router.get('/volunteer', authenticate, requireRole(['volunteer']), async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        r.id,
        r.announcement_id,
        r.status,
        r.message,
        r.requested_at,
        r.approved_at,
        r.completed_at,
        CASE WHEN $2 = 'uk' THEN COALESCE(a.title_uk, a.title_en) ELSE a.title_en END as announcement_title,
        CASE WHEN $2 = 'uk' THEN COALESCE(a.description_uk, a.description_en) ELSE a.description_en END as announcement_description,
        a.image_url as announcement_image,
        a.address as announcement_address,
        a.expiry_date::text as announcement_expiry,
        u.id as organization_id,
        u.name as organization_name,
        u.avatar_url as organization_avatar
      FROM reservations r
      JOIN announcements a ON r.announcement_id = a.id
      JOIN users u ON a.organization_id = u.id
      WHERE r.volunteer_id = $1
      ORDER BY r.requested_at DESC`,
      [req.user.id, req.query.language || 'en']
    )

    const bookings = result.rows.map(row => ({
      id: row.id,
      announcementId: row.announcement_id,
      status: row.status,
      message: row.message,
      requestedAt: row.requested_at,
      approvedAt: row.approved_at,
      completedAt: row.completed_at,
      announcement: {
        title: row.announcement_title,
        description: row.announcement_description,
        image: row.announcement_image,
        image_url: row.announcement_image,
        address: row.announcement_address,
        expiryDate: row.announcement_expiry
      },
      organization: {
        id: row.organization_id,
        name: row.organization_name,
        avatar: row.organization_avatar
      }
    }))

    res.json(bookings)
  } catch (error) {
    console.error('Get bookings error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Claim the listing and create its reservation in a single statement.
// PostgreSQL rechecks the WHERE clause after waiting on a concurrent update.
router.post('/', authenticate, requireRole(['volunteer']), [
  body('announcementId').isUUID(),
  body('message').optional({ values: 'null' }).isString().trim().isLength({ max: 2000 })
], async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() })

  const { announcementId, message } = req.body
  try {
    const { rows } = await pool.query(
      `WITH claimed AS (
         UPDATE announcements SET status = 'reserved'
         WHERE id = $1 AND status = 'active' AND expiry_date >= CURRENT_DATE
         RETURNING id, organization_id, title_en, title_uk
       ), booking AS (
         INSERT INTO reservations (announcement_id, volunteer_id, message)
         SELECT id, $2, $3 FROM claimed
         RETURNING id
       )
       SELECT booking.id, organization_id, title_en, title_uk FROM booking CROSS JOIN claimed`,
      [announcementId, req.user.id, message || null]
    )
    const reservation = rows[0]
    if (!reservation) {
      const found = await pool.query('SELECT id FROM announcements WHERE id = $1', [announcementId])
      return res.status(found.rowCount ? 409 : 404).json({ message: 'Announcement is not available' })
    }

    await notifyReservationRequested(reservation.organization_id, {
      volunteerName: req.user.name,
      announcementTitle: req.query.language === 'uk' && reservation.title_uk || reservation.title_en,
      volunteerMessage: message
    }).catch(error => console.error('Reservation notification failed', error.message))
    res.status(201).json({ id: reservation.id, message: 'Reservation request created successfully' })
  } catch (error) {
    console.error('Create reservation error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

function transition({ from, to, listingStatus }) {
  return async (req, res, next) => {
    const cancelling = to === 'cancelled'
    try {
      const { rows } = await pool.query(
        `WITH current_booking AS (
           SELECT r.id, r.status, r.volunteer_id, a.id AS announcement_id,
                  a.organization_id, a.status AS listing_status, a.expiry_date, a.weight_kg
           FROM reservations r JOIN announcements a ON a.id = r.announcement_id
           WHERE r.id = $1 FOR UPDATE OF a, r
         ), changed AS (
           UPDATE reservations r SET status = $4,
             approved_at = CASE WHEN $4 = 'approved' THEN NOW() ELSE r.approved_at END,
             collected_weight_kg = CASE WHEN $4 = 'completed' THEN b.weight_kg ELSE r.collected_weight_kg END,
             completed_at = CASE WHEN $4 = 'completed' THEN NOW() ELSE r.completed_at END
           FROM current_booking b
           WHERE r.id = b.id AND b.status = $3 AND b.listing_status = $5
             AND (CASE WHEN $4 = 'cancelled' THEN b.volunteer_id ELSE b.organization_id END) = $2
             AND ($4 <> 'approved' OR b.expiry_date >= CURRENT_DATE)
           RETURNING r.announcement_id
         ), listing AS (
           UPDATE announcements SET status = $6 FROM changed
           WHERE id = changed.announcement_id RETURNING id
         )
         SELECT b.*, listing.id AS updated FROM current_booking b LEFT JOIN listing ON true`,
        [req.params.id, req.user.id, from, to, from === 'pending' ? 'reserved' : 'confirmed', listingStatus]
      )
      const booking = rows[0]
      if (!booking) return res.status(404).json({ message: 'Reservation not found' })
      const owner = cancelling ? booking.volunteer_id : booking.organization_id
      if (owner !== req.user.id) return res.status(403).json({ message: 'Not authorized' })
      if (!booking.updated) return res.status(409).json({ message: 'Reservation cannot be changed' })

      if (!cancelling) {
        await notifyReservationUpdate(booking.volunteer_id, booking, to)
          .catch(error => console.error('Reservation notification failed', error.message))
      }
      res.json({ message: 'Reservation ' + to })
    } catch (error) {
      next(error)
    }
  }
}

router.param('id', (req, res, next, id) => {
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    return res.status(400).json({ message: 'Invalid reservation ID' })
  }
  next()
})

const organization = [authenticate, requireRole(['organization'])]
router.post('/:id/approve', organization, transition(transitions.approve))
router.post('/:id/reject', organization, transition(transitions.reject))
router.post('/:id/complete', organization, transition(transitions.complete))
router.delete('/:id', authenticate, requireRole(['volunteer']), transition(transitions.cancel))

export default router
