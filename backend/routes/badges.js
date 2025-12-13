import express from 'express'
import { authenticate } from '../middleware/auth.js'
import pool from '../config/database.js'

const router = express.Router()

// Get user badges
router.get('/user/:id', async (req, res) => {
  try {
    const { id } = req.params
    const { language = 'en' } = req.query

    const result = await pool.query(
      `SELECT 
        b.id,
        b.code,
        ${language === 'uk' ? 'COALESCE(b.name_uk, b.name_en)' : 'b.name_en'} as name,
        ${language === 'uk' ? 'COALESCE(b.description_uk, b.description_en)' : 'b.description_en'} as description,
        b.icon,
        b.color,
        ub.earned_at
      FROM user_badges ub
      JOIN badges b ON ub.badge_id = b.id
      WHERE ub.user_id = $1
      ORDER BY ub.earned_at DESC`,
      [id]
    )

    res.json(result.rows)
  } catch (error) {
    console.error('Get user badges error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Get user stats
router.get('/stats/:id', async (req, res) => {
  try {
    const { id } = req.params

    const result = await pool.query(
      `SELECT 
        us.*,
        (SELECT COUNT(*) FROM user_badges WHERE user_id = $1) as badges_count
      FROM user_stats us
      WHERE us.user_id = $1`,
      [id]
    )

    if (result.rows.length === 0) {
      // Create default stats if doesn't exist
      await pool.query(
        `INSERT INTO user_stats (user_id) VALUES ($1)`,
        [id]
      )
      const newResult = await pool.query(
        `SELECT 
          us.*,
          (SELECT COUNT(*) FROM user_badges WHERE user_id = $1) as badges_count
        FROM user_stats us
        WHERE us.user_id = $1`,
        [id]
      )
      const stats = newResult.rows[0]
      // Convert DECIMAL to number
      if (stats.average_rating) {
        stats.average_rating = parseFloat(stats.average_rating)
      }
      return res.json(stats)
    }

    const stats = result.rows[0]
    // Convert DECIMAL to number
    if (stats.average_rating) {
      stats.average_rating = parseFloat(stats.average_rating)
    }
    res.json(stats)
  } catch (error) {
    console.error('Get user stats error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Get all available badges
router.get('/available', async (req, res) => {
  try {
    const { language = 'en' } = req.query

    const result = await pool.query(
      `SELECT 
        id,
        code,
        ${language === 'uk' ? 'COALESCE(name_uk, name_en)' : 'name_en'} as name,
        ${language === 'uk' ? 'COALESCE(description_uk, description_en)' : 'description_en'} as description,
        icon,
        color,
        requirement_type,
        requirement_value
      FROM badges
      ORDER BY requirement_value ASC`
    )

    res.json(result.rows)
  } catch (error) {
    console.error('Get available badges error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Check and award badges (called after certain actions)
router.post('/check/:userId', authenticate, async (req, res) => {
  try {
    const { userId } = req.params

    // Only allow users to check their own badges or admins
    if (req.user.id !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' })
    }

    // Get user stats
    const statsResult = await pool.query(
      'SELECT * FROM user_stats WHERE user_id = $1',
      [userId]
    )

    if (statsResult.rows.length === 0) {
      await pool.query('INSERT INTO user_stats (user_id) VALUES ($1)', [userId])
    }

    const stats = statsResult.rows[0] || { total_announcements: 0, total_completed_reservations: 0, total_reviews_received: 0 }

    // Get all badges
    const badgesResult = await pool.query('SELECT * FROM badges')
    const badges = badgesResult.rows

    // Get user's existing badges
    const userBadgesResult = await pool.query(
      'SELECT badge_id FROM user_badges WHERE user_id = $1',
      [userId]
    )
    const userBadgeIds = new Set(userBadgesResult.rows.map(r => r.badge_id))

    const newBadges = []

    // Check each badge
    for (const badge of badges) {
      if (userBadgeIds.has(badge.id)) continue // Already earned

      let earned = false

      switch (badge.requirement_type) {
        case 'announcements':
          earned = (stats.total_announcements || 0) >= badge.requirement_value
          break
        case 'reservations':
          earned = (stats.total_completed_reservations || 0) >= badge.requirement_value
          break
        case 'reviews':
          earned = (stats.total_reviews_received || 0) >= badge.requirement_value
          break
        case 'custom':
          // Handle custom badges (like early_bird)
          if (badge.code === 'early_bird') {
            const userResult = await pool.query(
              'SELECT created_at FROM users WHERE id = $1',
              [userId]
            )
            if (userResult.rows.length > 0) {
              const userCreated = new Date(userResult.rows[0].created_at)
              const now = new Date()
              const daysSinceCreation = (now - userCreated) / (1000 * 60 * 60 * 24)
              earned = daysSinceCreation <= 30 // Joined in first month
            }
          }
          break
      }

      if (earned) {
        await pool.query(
          'INSERT INTO user_badges (user_id, badge_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [userId, badge.id]
        )
        newBadges.push(badge)
      }
    }

    res.json({ newBadges, total: newBadges.length })
  } catch (error) {
    console.error('Check badges error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Admin: Award badge to user
router.post('/award', authenticate, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' })
    }

    const { userId, badgeId } = req.body

    if (!userId || !badgeId) {
      return res.status(400).json({ message: 'userId and badgeId are required' })
    }

    // Check if badge exists
    const badgeCheck = await pool.query('SELECT id FROM badges WHERE id = $1', [badgeId])
    if (badgeCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Badge not found' })
    }

    // Check if user exists
    const userCheck = await pool.query('SELECT id FROM users WHERE id = $1', [userId])
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' })
    }

    // Award badge (ignore if already exists)
    const result = await pool.query(
      'INSERT INTO user_badges (user_id, badge_id) VALUES ($1, $2) ON CONFLICT (user_id, badge_id) DO NOTHING RETURNING *',
      [userId, badgeId]
    )

    if (result.rows.length === 0) {
      return res.json({ message: 'Badge already awarded to this user', alreadyExists: true })
    }

    res.json({ message: 'Badge awarded successfully', badge: result.rows[0] })
  } catch (error) {
    console.error('Award badge error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Admin: Remove badge from user
router.delete('/award/:userId/:badgeId', authenticate, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' })
    }

    const { userId, badgeId } = req.params

    const result = await pool.query(
      'DELETE FROM user_badges WHERE user_id = $1 AND badge_id = $2 RETURNING *',
      [userId, badgeId]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Badge assignment not found' })
    }

    res.json({ message: 'Badge removed successfully' })
  } catch (error) {
    console.error('Remove badge error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router

