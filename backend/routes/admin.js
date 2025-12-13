import express from 'express'
import { authenticate, requireRole } from '../middleware/auth.js'
import pool from '../config/database.js'

const router = express.Router()

// All admin routes require admin role
router.use(authenticate)
router.use(requireRole(['admin']))

// Dashboard statistics
router.get('/stats', async (req, res) => {
  try {
    const [
      usersStats,
      announcementsStats,
      reservationsStats,
      reviewsStats,
      recentActivity
    ] = await Promise.all([
      // Users statistics
      pool.query(`
        SELECT 
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE role = 'volunteer') as volunteers,
          COUNT(*) FILTER (WHERE role = 'organization') as organizations,
          COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days') as new_last_month
        FROM users
      `),
      
      // Announcements statistics
      pool.query(`
        SELECT 
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE status = 'active') as active,
          COUNT(*) FILTER (WHERE status = 'completed') as completed,
          COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days') as new_last_month
        FROM announcements
      `),
      
      // Reservations statistics
      pool.query(`
        SELECT 
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE status = 'pending') as pending,
          COUNT(*) FILTER (WHERE status = 'approved') as approved,
          COUNT(*) FILTER (WHERE status = 'completed') as completed
        FROM reservations
      `),
      
      // Reviews statistics
      pool.query(`
        SELECT 
          COUNT(*) as total,
          AVG(rating) as average_rating,
          COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days') as new_last_month
        FROM reviews
      `),
      
      // Recent activity (last 10 announcements)
      pool.query(`
        SELECT a.id, a.title_en, a.status, a.created_at, u.name as organization_name
        FROM announcements a
        JOIN users u ON a.organization_id = u.id
        ORDER BY a.created_at DESC
        LIMIT 10
      `)
    ])

    res.json({
      users: usersStats.rows[0],
      announcements: announcementsStats.rows[0],
      reservations: reservationsStats.rows[0],
      reviews: reviewsStats.rows[0],
      recentActivity: recentActivity.rows
    })
  } catch (error) {
    console.error('Admin stats error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Get all users with pagination
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 20, search = '', role = '' } = req.query
    const offset = (page - 1) * limit

    let query = `
      SELECT 
        u.id, u.name, u.email, u.role, u.avatar_url, u.created_at,
        (SELECT COUNT(*) FROM announcements WHERE organization_id = u.id) as announcements_count,
        (SELECT COUNT(*) FROM reservations WHERE volunteer_id = u.id) as reservations_count,
        (SELECT AVG(rating) FROM reviews WHERE reviewed_id = u.id) as average_rating
      FROM users u
      WHERE 1=1
    `
    const params = []

    if (search) {
      query += ` AND (u.name ILIKE $${params.length + 1} OR u.email ILIKE $${params.length + 1})`
      params.push(`%${search}%`)
    }

    if (role) {
      query += ` AND u.role = $${params.length + 1}`
      params.push(role)
    }

    query += ` ORDER BY u.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`
    params.push(limit, offset)

    const result = await pool.query(query, params)

    // Get total count
    let countQuery = 'SELECT COUNT(*) FROM users WHERE 1=1'
    const countParams = []
    if (search) {
      countQuery += ` AND (name ILIKE $${countParams.length + 1} OR email ILIKE $${countParams.length + 1})`
      countParams.push(`%${search}%`)
    }
    if (role) {
      countQuery += ` AND role = $${countParams.length + 1}`
      countParams.push(role)
    }
    const countResult = await pool.query(countQuery, countParams)

    res.json({
      users: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count),
        pages: Math.ceil(countResult.rows[0].count / limit)
      }
    })
  } catch (error) {
    console.error('Get users error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Update user role
router.patch('/users/:id/role', async (req, res) => {
  try {
    const { id } = req.params
    const { role } = req.body

    if (!['volunteer', 'organization', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' })
    }

    await pool.query(
      'UPDATE users SET role = $1 WHERE id = $2',
      [role, id]
    )

    res.json({ message: 'User role updated' })
  } catch (error) {
    console.error('Update role error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Delete user
router.delete('/users/:id', async (req, res) => {
  try {
    const { id } = req.params

    // Prevent deleting yourself
    if (id === req.user.id) {
      return res.status(400).json({ message: 'Cannot delete your own account' })
    }

    await pool.query('DELETE FROM users WHERE id = $1', [id])

    res.json({ message: 'User deleted' })
  } catch (error) {
    console.error('Delete user error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Get all announcements with filters
router.get('/announcements', async (req, res) => {
  try {
    const { page = 1, limit = 20, status = '', search = '' } = req.query
    const offset = (page - 1) * limit

    let query = `
      SELECT 
        a.*, u.name as organization_name, u.email as organization_email
      FROM announcements a
      JOIN users u ON a.organization_id = u.id
      WHERE 1=1
    `
    const params = []

    if (status) {
      query += ` AND a.status = $${params.length + 1}`
      params.push(status)
    }

    if (search) {
      query += ` AND (a.title_en ILIKE $${params.length + 1} OR a.title_uk ILIKE $${params.length + 1})`
      params.push(`%${search}%`)
    }

    query += ` ORDER BY a.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`
    params.push(limit, offset)

    const result = await pool.query(query, params)

    // Get total count
    let countQuery = 'SELECT COUNT(*) FROM announcements WHERE 1=1'
    const countParams = []
    if (status) {
      countQuery += ` AND status = $${countParams.length + 1}`
      countParams.push(status)
    }
    if (search) {
      countQuery += ` AND (title_en ILIKE $${countParams.length + 1} OR title_uk ILIKE $${countParams.length + 1})`
      countParams.push(`%${search}%`)
    }
    const countResult = await pool.query(countQuery, countParams)

    res.json({
      announcements: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count),
        pages: Math.ceil(countResult.rows[0].count / limit)
      }
    })
  } catch (error) {
    console.error('Get announcements error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Delete announcement
router.delete('/announcements/:id', async (req, res) => {
  try {
    const { id } = req.params

    await pool.query('DELETE FROM announcements WHERE id = $1', [id])

    res.json({ message: 'Announcement deleted' })
  } catch (error) {
    console.error('Delete announcement error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router

