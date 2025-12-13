import express from 'express'
import { authenticate, requireRole } from '../middleware/auth.js'
import pool from '../config/database.js'
import { createNotification } from '../services/notifications.js'

const router = express.Router()

// Get user's notifications
router.get('/', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 20, unreadOnly = false } = req.query
    const offset = (page - 1) * limit

    let query = `
      SELECT id, type, title, message, link, read, created_at
      FROM notifications
      WHERE user_id = $1
    `
    const params = [req.user.id]

    if (unreadOnly === 'true') {
      query += ' AND read = false'
    }

    query += ' ORDER BY created_at DESC LIMIT $2 OFFSET $3'
    params.push(limit, offset)

    const result = await pool.query(query, params)

    // Get total count
    const countQuery = unreadOnly === 'true'
      ? 'SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND read = false'
      : 'SELECT COUNT(*) FROM notifications WHERE user_id = $1'
    const countResult = await pool.query(countQuery, [req.user.id])

    res.json({
      notifications: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count),
        pages: Math.ceil(countResult.rows[0].count / limit)
      }
    })
  } catch (error) {
    console.error('Get notifications error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Mark notification as read
router.patch('/:id/read', authenticate, async (req, res) => {
  try {
    const { id } = req.params

    await pool.query(
      'UPDATE notifications SET read = true WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    )

    res.json({ message: 'Notification marked as read' })
  } catch (error) {
    console.error('Mark read error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Mark all as read
router.patch('/read-all', authenticate, async (req, res) => {
  try {
    await pool.query(
      'UPDATE notifications SET read = true WHERE user_id = $1 AND read = false',
      [req.user.id]
    )

    res.json({ message: 'All notifications marked as read' })
  } catch (error) {
    console.error('Mark all read error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Get notification preferences
router.get('/preferences', authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM notification_preferences WHERE user_id = $1',
      [req.user.id]
    )

    if (result.rows.length === 0) {
      // Create default preferences
      await pool.query(
        `INSERT INTO notification_preferences (user_id)
         VALUES ($1)
         RETURNING *`,
        [req.user.id]
      )
      const newResult = await pool.query(
        'SELECT * FROM notification_preferences WHERE user_id = $1',
        [req.user.id]
      )
      return res.json(newResult.rows[0])
    }

    res.json(result.rows[0])
  } catch (error) {
    console.error('Get preferences error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Update notification preferences
router.put('/preferences', authenticate, async (req, res) => {
  try {
    const {
      email_enabled,
      push_enabled,
      email_new_announcements,
      email_reservation_updates,
      email_reviews,
      push_new_announcements,
      push_reservation_updates,
      push_reviews
    } = req.body

    // Check if preferences exist
    const checkResult = await pool.query(
      'SELECT id FROM notification_preferences WHERE user_id = $1',
      [req.user.id]
    )

    if (checkResult.rows.length === 0) {
      // Create preferences
      await pool.query(
        `INSERT INTO notification_preferences (
          user_id, email_enabled, push_enabled,
          email_new_announcements, email_reservation_updates, email_reviews,
          push_new_announcements, push_reservation_updates, push_reviews
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          req.user.id,
          email_enabled ?? true,
          push_enabled ?? true,
          email_new_announcements ?? true,
          email_reservation_updates ?? true,
          email_reviews ?? true,
          push_new_announcements ?? true,
          push_reservation_updates ?? true,
          push_reviews ?? true
        ]
      )
    } else {
      // Update preferences
      await pool.query(
        `UPDATE notification_preferences SET
          email_enabled = $1,
          push_enabled = $2,
          email_new_announcements = $3,
          email_reservation_updates = $4,
          email_reviews = $5,
          push_new_announcements = $6,
          push_reservation_updates = $7,
          push_reviews = $8
        WHERE user_id = $9`,
        [
          email_enabled ?? true,
          push_enabled ?? true,
          email_new_announcements ?? true,
          email_reservation_updates ?? true,
          email_reviews ?? true,
          push_new_announcements ?? true,
          push_reservation_updates ?? true,
          push_reviews ?? true,
          req.user.id
        ]
      )
    }

    const result = await pool.query(
      'SELECT * FROM notification_preferences WHERE user_id = $1',
      [req.user.id]
    )

    res.json(result.rows[0])
  } catch (error) {
    console.error('Update preferences error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Subscribe to push notifications
router.post('/push/subscribe', authenticate, async (req, res) => {
  try {
    const { endpoint, keys } = req.body

    if (!endpoint || !keys || !keys.p256dh || !keys.auth) {
      return res.status(400).json({ message: 'Invalid subscription data' })
    }

    await pool.query(
      `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, endpoint) DO UPDATE SET
         p256dh = EXCLUDED.p256dh,
         auth = EXCLUDED.auth`,
      [req.user.id, endpoint, keys.p256dh, keys.auth]
    )

    res.json({ message: 'Push subscription saved' })
  } catch (error) {
    console.error('Subscribe push error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Unsubscribe from push notifications
router.post('/push/unsubscribe', authenticate, async (req, res) => {
  try {
    const { endpoint } = req.body

    await pool.query(
      'DELETE FROM push_subscriptions WHERE user_id = $1 AND endpoint = $2',
      [req.user.id, endpoint]
    )

    res.json({ message: 'Push subscription removed' })
  } catch (error) {
    console.error('Unsubscribe push error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Get VAPID public key
router.get('/push/vapid-key', async (req, res) => {
  const { getVapidPublicKey } = await import('../services/push.js')
  const publicKey = getVapidPublicKey()
  
  if (!publicKey) {
    return res.status(503).json({ message: 'Push notifications not configured' })
  }
  
  res.json({ publicKey })
})

export default router

