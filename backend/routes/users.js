import express from 'express'
import { body, validationResult } from 'express-validator'
import bcrypt from 'bcryptjs'
import pool from '../config/database.js'
import { authenticate } from '../middleware/auth.js'

const router = express.Router()

// Get user profile
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const { language = 'en' } = req.query

    console.log('Getting user profile for ID:', id, 'Type:', typeof id)

    // First, ensure cover_image column exists
    try {
      await pool.query(`
        ALTER TABLE users 
        ADD COLUMN IF NOT EXISTS cover_image TEXT
      `)
    } catch (alterError) {
      // Column might already exist, ignore error
      console.log('Cover image column check:', alterError.message)
    }

    const result = await pool.query(
      `SELECT 
        u.id,
        u.name,
        u.email,
        u.role,
        u.avatar_url,
        COALESCE(u.cover_image, NULL) as cover_image,
        u.phone,
        u.address,
        u.language,
        u.created_at,
        (SELECT COUNT(*) FROM announcements WHERE organization_id = u.id) as announcements_count,
        (SELECT AVG(rating)::numeric(10,2) FROM reviews WHERE reviewed_id = u.id) as avg_rating,
        (SELECT COUNT(*) FROM reviews WHERE reviewed_id = u.id) as reviews_count
      FROM users u
      WHERE u.id = $1`,
      [id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' })
    }

    const user = result.rows[0]
    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar_url,
      coverImage: user.cover_image,
      phone: user.phone,
      address: user.address,
      language: user.language,
      joinedDate: user.created_at,
      stats: {
        announcements: parseInt(user.announcements_count) || 0,
        reviews: parseInt(user.reviews_count) || 0,
        rating: parseFloat(user.avg_rating) || 0
      }
    })
  } catch (error) {
    console.error('Get user error:', error)
    console.error('Error details:', error.message)
    console.error('Error stack:', error.stack)
    res.status(500).json({ 
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    })
  }
})

// Update user profile
router.put('/:id', authenticate, [
  body('name').optional().trim().notEmpty(),
  body('email').optional().isEmail(),
  body('phone').optional().isString(),
  body('address').optional().isString(),
  body('language').optional().isIn(['en', 'uk'])
], async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const { id } = req.params
    const { name, email, phone, address, language, avatar, coverImage } = req.body

    // Check if user is updating their own profile
    if (req.user.id !== id) {
      return res.status(403).json({ message: 'Not authorized' })
    }

    // Check if email is being changed and if it's already taken
    if (email && email !== req.user.email) {
      const emailCheck = await pool.query(
        'SELECT id FROM users WHERE email = $1 AND id != $2',
        [email, id]
      )
      if (emailCheck.rows.length > 0) {
        return res.status(400).json({ message: 'Email already in use' })
      }
    }

    const result = await pool.query(
      `UPDATE users 
       SET name = COALESCE($1, name),
           email = COALESCE($2, email),
           phone = COALESCE($3, phone),
           address = COALESCE($4, address),
           language = COALESCE($5, language),
           avatar_url = COALESCE($6, avatar_url),
           cover_image = COALESCE($7, cover_image),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $8
       RETURNING id, name, email, role, avatar_url, cover_image, language, phone, address`,
      [name, email, phone, address, language, avatar, coverImage, id]
    )

    res.json({
      message: 'Profile updated successfully',
      user: result.rows[0]
    })
  } catch (error) {
    console.error('Update user error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Change password
router.post('/:id/change-password', authenticate, [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const { id } = req.params
    const { currentPassword, newPassword } = req.body

    // Check if user is changing their own password
    if (req.user.id !== id) {
      return res.status(403).json({ message: 'Not authorized' })
    }

    // Get current password hash
    const result = await pool.query(
      'SELECT password_hash FROM users WHERE id = $1',
      [id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' })
    }

    // Verify current password
    const isValid = await bcrypt.compare(currentPassword, result.rows[0].password_hash)
    if (!isValid) {
      return res.status(401).json({ message: 'Current password is incorrect' })
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, 10)

    // Update password
    await pool.query(
      'UPDATE users SET password_hash = $1 WHERE id = $2',
      [newPasswordHash, id]
    )

    res.json({ message: 'Password changed successfully' })
  } catch (error) {
    console.error('Change password error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router

