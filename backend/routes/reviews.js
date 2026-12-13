import express from 'express'
import { body, validationResult } from 'express-validator'
import pool from '../config/database.js'
import { authenticate } from '../middleware/auth.js'

const router = express.Router()

// Get reviews for a user
router.get('/user/:id', async (req, res) => {
  try {
    const { id } = req.params

    const result = await pool.query(
      `SELECT 
        r.id,
        r.rating,
        r.comment,
        r.created_at,
        r.reviewer_id,
        u.name as reviewer_name,
        u.avatar_url as reviewer_avatar,
        u.role as reviewer_role,
        res.id as reservation_id
      FROM reviews r
      JOIN users u ON r.reviewer_id = u.id
      LEFT JOIN reservations res ON r.reservation_id = res.id
      WHERE r.reviewed_id = $1
      ORDER BY r.created_at DESC`,
      [id]
    )

    res.json(result.rows)
  } catch (error) {
    console.error('Get reviews error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Create a review
router.post('/', authenticate, [
  body('reservation_id').isUUID().withMessage('Valid reservation ID is required'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment').optional({ values: 'null' }).isString().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: errors.array().map(err => err.msg).join(', '),
        errors: errors.array() 
      })
    }

    const { reservation_id, rating, comment } = req.body
    const reviewer_id = req.user.id

    // Check if reservation exists and is completed
    const reservationResult = await pool.query(
      `SELECT 
        r.id,
        r.status,
        r.volunteer_id,
        a.organization_id
      FROM reservations r
      JOIN announcements a ON r.announcement_id = a.id
      WHERE r.id = $1`,
      [reservation_id]
    )

    if (reservationResult.rows.length === 0) {
      return res.status(404).json({ message: 'Reservation not found' })
    }

    const reservation = reservationResult.rows[0]

    if (reservation.status !== 'completed') {
      return res.status(400).json({ message: 'Reservation must be completed before leaving a review' })
    }

    // Determine who is being reviewed
    let reviewed_id
    if (req.user.role === 'organization' && reservation.organization_id === reviewer_id) {
      // Organization is reviewing the volunteer
      reviewed_id = reservation.volunteer_id
    } else if (req.user.role === 'volunteer' && reservation.volunteer_id === reviewer_id) {
      // Volunteer is reviewing the organization
      reviewed_id = reservation.organization_id
    } else {
      return res.status(403).json({ message: 'Only participants can review a pickup' })
    }

    // Check if review already exists
    const existingReview = await pool.query(
      'SELECT id FROM reviews WHERE reservation_id = $1 AND reviewer_id = $2',
      [reservation_id, reviewer_id]
    )

    if (existingReview.rows.length > 0) {
      return res.status(400).json({ message: 'Review already exists for this reservation' })
    }

    // Create review
    const result = await pool.query(
      `INSERT INTO reviews (reservation_id, reviewer_id, reviewed_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [reservation_id, reviewer_id, reviewed_id, rating, comment || null]
    )

    // Update user rating (calculate average)
    const avgRatingResult = await pool.query(
      `SELECT AVG(rating)::numeric(10,2) as avg_rating, COUNT(*) as review_count
       FROM reviews
       WHERE reviewed_id = $1`,
      [reviewed_id]
    )

    res.json({
      review: result.rows[0],
      stats: {
        avgRating: parseFloat(avgRatingResult.rows[0].avg_rating) || 0,
        reviewCount: parseInt(avgRatingResult.rows[0].review_count) || 0
      }
    })
  } catch (error) {
    console.error('Create review error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Get review statistics for a user
router.get('/stats/:id', async (req, res) => {
  try {
    const { id } = req.params

    const result = await pool.query(
      `SELECT 
        AVG(rating)::numeric(10,2) as avg_rating,
        COUNT(*) as review_count,
        COUNT(CASE WHEN rating = 5 THEN 1 END) as five_star,
        COUNT(CASE WHEN rating = 4 THEN 1 END) as four_star,
        COUNT(CASE WHEN rating = 3 THEN 1 END) as three_star,
        COUNT(CASE WHEN rating = 2 THEN 1 END) as two_star,
        COUNT(CASE WHEN rating = 1 THEN 1 END) as one_star
      FROM reviews
      WHERE reviewed_id = $1`,
      [id]
    )

    const stats = result.rows[0]
    res.json({
      avgRating: parseFloat(stats.avg_rating) || 0,
      reviewCount: parseInt(stats.review_count) || 0,
      distribution: {
        five: parseInt(stats.five_star) || 0,
        four: parseInt(stats.four_star) || 0,
        three: parseInt(stats.three_star) || 0,
        two: parseInt(stats.two_star) || 0,
        one: parseInt(stats.one_star) || 0
      }
    })
  } catch (error) {
    console.error('Get review stats error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router

