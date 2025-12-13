import express from 'express'
import { body, validationResult } from 'express-validator'
import pool from '../config/database.js'
import { authenticate } from '../middleware/auth.js'

const router = express.Router()

// Get all reservations (for organizations - their announcements' reservations)
router.get('/organization', authenticate, async (req, res) => {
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
        a.title_en as announcement_title,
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
      [req.user.id]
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
router.get('/volunteer', authenticate, async (req, res) => {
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
        a.title_en as announcement_title,
        a.description_en as announcement_description,
        a.image_url as announcement_image,
        a.address as announcement_address,
        a.expiry_date as announcement_expiry,
        u.id as organization_id,
        u.name as organization_name,
        u.avatar_url as organization_avatar
      FROM reservations r
      JOIN announcements a ON r.announcement_id = a.id
      JOIN users u ON a.organization_id = u.id
      WHERE r.volunteer_id = $1
      ORDER BY r.requested_at DESC`,
      [req.user.id]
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

// Create reservation
router.post('/', authenticate, [
  body('announcementId').isUUID().withMessage('Valid announcement ID is required'),
  body('message').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const { announcementId, message } = req.body

    // Check if announcement exists and is active
    const announcementCheck = await pool.query(
      'SELECT id, status FROM announcements WHERE id = $1',
      [announcementId]
    )

    if (announcementCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Announcement not found' })
    }

    if (announcementCheck.rows[0].status !== 'active') {
      return res.status(400).json({ message: 'Announcement is not available' })
    }

    // Check if user already has a pending reservation
    const existingReservation = await pool.query(
      'SELECT id FROM reservations WHERE announcement_id = $1 AND volunteer_id = $2 AND status = $3',
      [announcementId, req.user.id, 'pending']
    )

    if (existingReservation.rows.length > 0) {
      return res.status(400).json({ message: 'You already have a pending request for this announcement' })
    }

    // Get announcement and organization info
    const announcementInfo = await pool.query(
      `SELECT a.id, a.title_en, a.title_uk, a.organization_id, u.name as organization_name
       FROM announcements a
       JOIN users u ON a.organization_id = u.id
       WHERE a.id = $1`,
      [announcementId]
    )

    if (announcementInfo.rows.length === 0) {
      return res.status(404).json({ message: 'Announcement not found' })
    }

    const announcement = announcementInfo.rows[0]
    const language = req.query.language || 'en'
    const announcementTitle = language === 'uk' && announcement.title_uk 
      ? announcement.title_uk 
      : announcement.title_en

    // Create reservation
    const result = await pool.query(
      `INSERT INTO reservations (announcement_id, volunteer_id, message, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING id, status, requested_at`,
      [announcementId, req.user.id, message || null]
    )

    // Update announcement status to reserved
    await pool.query(
      'UPDATE announcements SET status = $1 WHERE id = $2',
      ['reserved', announcementId]
    )

    // Notify organization about new reservation request
    try {
      const { notifyReservationRequested } = await import('../services/notifications.js')
      const notificationResult = await notifyReservationRequested(announcement.organization_id, {
        volunteerName: req.user.name,
        announcementTitle: announcementTitle,
        reservationId: result.rows[0].id,
        volunteerMessage: message
      })
      
      if (notificationResult && notificationResult.success) {
        console.log(`✅ Notification created and sent to organization ${announcement.organization_id} about new reservation`)
      } else {
        console.log(`⚠️ Notification created but may not have been sent. Result:`, notificationResult)
      }
    } catch (notifError) {
      console.error('❌ Notification error:', notifError)
      console.error('Error stack:', notifError.stack)
    }

    res.status(201).json({
      id: result.rows[0].id,
      message: 'Reservation request created successfully'
    })
  } catch (error) {
    console.error('Create reservation error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Approve reservation
router.post('/:id/approve', authenticate, async (req, res) => {
  try {
    const { id } = req.params

    // Check if reservation exists and announcement belongs to user
    const checkResult = await pool.query(
      `SELECT r.id, r.announcement_id, a.organization_id
       FROM reservations r
       JOIN announcements a ON r.announcement_id = a.id
       WHERE r.id = $1`,
      [id]
    )

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Reservation not found' })
    }

    if (checkResult.rows[0].organization_id !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' })
    }

    // Update reservation
    await pool.query(
      `UPDATE reservations 
       SET status = 'approved', approved_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [id]
    )

    // Update announcement status
    await pool.query(
      'UPDATE announcements SET status = $1 WHERE id = $2',
      ['confirmed', checkResult.rows[0].announcement_id]
    )

    // Notify volunteer
    try {
      const reservationResult = await pool.query(
        'SELECT volunteer_id FROM reservations WHERE id = $1',
        [id]
      )
      if (reservationResult.rows.length > 0) {
        const { notifyReservationUpdate } = await import('../services/notifications.js')
        await notifyReservationUpdate(reservationResult.rows[0].volunteer_id, { id }, 'approved')
        console.log(`📧 Notification sent to volunteer about approved reservation`)
      }
    } catch (notifError) {
      console.error('Notification error (non-critical):', notifError)
    }

    res.json({ message: 'Reservation approved successfully' })
  } catch (error) {
    console.error('Approve reservation error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Reject reservation
router.post('/:id/reject', authenticate, async (req, res) => {
  try {
    const { id } = req.params

    // Check if reservation exists and announcement belongs to user
    const checkResult = await pool.query(
      `SELECT r.id, r.announcement_id, a.organization_id, a.status
       FROM reservations r
       JOIN announcements a ON r.announcement_id = a.id
       WHERE r.id = $1`,
      [id]
    )

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Reservation not found' })
    }

    if (checkResult.rows[0].organization_id !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' })
    }

    // Update reservation
    await pool.query(
      `UPDATE reservations SET status = 'rejected' WHERE id = $1`,
      [id]
    )

    // If this was the only reservation, set announcement back to active
    const otherReservations = await pool.query(
      `SELECT id FROM reservations 
       WHERE announcement_id = $1 AND status = 'pending' AND id != $2`,
      [checkResult.rows[0].announcement_id, id]
    )

    if (otherReservations.rows.length === 0 && checkResult.rows[0].status === 'reserved') {
      await pool.query(
        'UPDATE announcements SET status = $1 WHERE id = $2',
        ['active', checkResult.rows[0].announcement_id]
      )
    }

    // Notify volunteer
    try {
      const reservationResult = await pool.query(
        'SELECT volunteer_id FROM reservations WHERE id = $1',
        [id]
      )
      if (reservationResult.rows.length > 0) {
        const { notifyReservationUpdate } = await import('../services/notifications.js')
        await notifyReservationUpdate(reservationResult.rows[0].volunteer_id, { id }, 'rejected')
        console.log(`📧 Notification sent to volunteer about rejected reservation`)
      }
    } catch (notifError) {
      console.error('Notification error (non-critical):', notifError)
    }

    res.json({ message: 'Reservation rejected' })
  } catch (error) {
    console.error('Reject reservation error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Cancel reservation (by volunteer)
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params

    // Check if reservation exists and belongs to user
    const checkResult = await pool.query(
      `SELECT r.id, r.announcement_id, r.status, a.status as announcement_status
       FROM reservations r
       JOIN announcements a ON r.announcement_id = a.id
       WHERE r.id = $1 AND r.volunteer_id = $2`,
      [id, req.user.id]
    )

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Reservation not found' })
    }

    if (checkResult.rows[0].status !== 'pending') {
      return res.status(400).json({ message: 'Only pending reservations can be cancelled' })
    }

    // Delete reservation
    await pool.query('DELETE FROM reservations WHERE id = $1', [id])

    // If announcement was reserved, set it back to active
    if (checkResult.rows[0].announcement_status === 'reserved') {
      const otherReservations = await pool.query(
        `SELECT id FROM reservations 
         WHERE announcement_id = $1 AND status = 'pending'`,
        [checkResult.rows[0].announcement_id]
      )

      if (otherReservations.rows.length === 0) {
        await pool.query(
          'UPDATE announcements SET status = $1 WHERE id = $2',
          ['active', checkResult.rows[0].announcement_id]
        )
      }
    }

    res.json({ message: 'Reservation cancelled successfully' })
  } catch (error) {
    console.error('Cancel reservation error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Complete reservation
router.post('/:id/complete', authenticate, async (req, res) => {
  try {
    const { id } = req.params

    // Check if reservation exists and announcement belongs to user
    const checkResult = await pool.query(
      `SELECT r.id, r.announcement_id, a.organization_id
       FROM reservations r
       JOIN announcements a ON r.announcement_id = a.id
       WHERE r.id = $1`,
      [id]
    )

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Reservation not found' })
    }

    if (checkResult.rows[0].organization_id !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' })
    }

    // Update reservation
    await pool.query(
      `UPDATE reservations 
       SET status = 'completed', completed_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [id]
    )

    // Update announcement status
    await pool.query(
      'UPDATE announcements SET status = $1 WHERE id = $2',
      ['completed', checkResult.rows[0].announcement_id]
    )

    // Notify volunteer
    try {
      const reservationResult = await pool.query(
        'SELECT volunteer_id FROM reservations WHERE id = $1',
        [id]
      )
      if (reservationResult.rows.length > 0) {
        const { notifyReservationUpdate } = await import('../services/notifications.js')
        await notifyReservationUpdate(reservationResult.rows[0].volunteer_id, { id }, 'completed')
      }
    } catch (notifError) {
      console.error('Notification error (non-critical):', notifError)
    }

    res.json({ message: 'Reservation marked as completed' })
  } catch (error) {
    console.error('Complete reservation error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router

