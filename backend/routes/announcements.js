import { validWeight } from '../../shared/pickup.js'
import express from 'express'
import { body, validationResult, query } from 'express-validator'
import pool from '../config/database.js'
import { authenticate, requireRole } from '../middleware/auth.js'

const router = express.Router()

// Get all announcements with filters
router.get('/', [
  query('search').optional(),
  query('category').optional(),
  query('status').optional(),
  query('language').optional().isIn(['en', 'uk'])
], async (req, res) => {
  try {
    const { search, category, status, language = 'en' } = req.query
        let queryText = `
          SELECT 
            a.id,
            a.organization_id,
            ${language === 'uk' ? 'COALESCE(a.title_uk, a.title_en)' : 'a.title_en'} as title,
            ${language === 'uk' ? 'COALESCE(a.description_uk, a.description_en)' : 'a.description_en'} as description,
            a.category,
            a.address,
            a.latitude,
            a.longitude,
            a.expiry_date::text AS expiry_date,
            a.weight_kg, a.image_url,
            a.status,
            a.created_at,
            u.name as organization_name,
            u.avatar_url as organization_avatar
          FROM announcements a
          JOIN users u ON a.organization_id = u.id
          WHERE 1=1
        `
        const params = []
        let paramCount = 1

        // Filter by organization_id if provided (for dashboard)
        if (req.query.organization_id) {
          queryText += ` AND a.organization_id = $${paramCount}`
          params.push(req.query.organization_id)
          paramCount++
        }
    
    if (req.query.includeCompleted !== 'true') {
      queryText += ' AND a.expiry_date >= CURRENT_DATE'
    }

    // By default, exclude completed and cancelled announcements (unless explicitly requested)
    if (!status && req.query.includeCompleted !== 'true') {
      queryText += ` AND a.status NOT IN ('completed', 'cancelled')`
    }

    if (status) {
      // Handle comma-separated statuses
      if (status.includes(',')) {
        const statuses = status.split(',')
        queryText += ` AND a.status = ANY($${paramCount}::text[])`
        params.push(statuses)
        paramCount++
      } else {
        queryText += ` AND a.status = $${paramCount}`
        params.push(status)
        paramCount++
      }
    }

    if (category) {
      queryText += ` AND a.category = $${paramCount}`
      params.push(category)
      paramCount++
    }

    if (search) {
      queryText += ` AND (
        a.title_en ILIKE $${paramCount} OR 
        a.title_uk ILIKE $${paramCount} OR
        a.description_en ILIKE $${paramCount} OR
        a.description_uk ILIKE $${paramCount} OR
        a.address ILIKE $${paramCount}
      )`
      params.push(`%${search}%`)
      paramCount++
    }

    queryText += ' ORDER BY a.created_at DESC'

    const result = await pool.query(queryText, params)

    const announcements = result.rows.map(row => ({
      id: row.id,
      organization_id: row.organization_id,
      title: row.title,
      description: row.description,
      category: row.category,
      address: row.address,
      latitude: row.latitude,
      longitude: row.longitude,
      expiry_date: row.expiry_date,
      weight_kg: row.weight_kg == null ? null : Number(row.weight_kg),
      image_url: row.image_url,
      status: row.status,
      created_at: row.created_at,
      organization_name: row.organization_name,
      organization_avatar: row.organization_avatar
    }))

    res.json(announcements)
  } catch (error) {
    console.error('Get announcements error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Get single announcement
router.get('/:id', [
  query('language').optional().isIn(['en', 'uk'])
], async (req, res) => {
  try {
    const { id } = req.params
    const { language = 'en' } = req.query

    const result = await pool.query(
      `SELECT 
        a.id,
        a.organization_id,
        a.title_en, a.title_uk, a.description_en, a.description_uk,
        ${language === 'uk' ? 'COALESCE(a.title_uk, a.title_en)' : 'a.title_en'} as title,
        ${language === 'uk' ? 'COALESCE(a.description_uk, a.description_en)' : 'a.description_en'} as description,
        a.category,
        a.address,
        a.latitude,
        a.longitude,
        a.expiry_date::text AS expiry_date,
        a.weight_kg, a.image_url,
        a.status,
        a.created_at,
        u.name as organization_name,
        u.avatar_url as organization_avatar
      FROM announcements a
      JOIN users u ON a.organization_id = u.id
      WHERE a.id = $1`,
      [id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Announcement not found' })
    }

    const row = result.rows[0]
    const announcement = {
      id: row.id,
      title: row.title,
      description: row.description,
      titleEn: row.title_en,
      titleUk: row.title_uk,
      descriptionEn: row.description_en,
      descriptionUk: row.description_uk,
      category: row.category,
      address: row.address,
      coordinates: row.latitude && row.longitude ? {
        lat: parseFloat(row.latitude),
        lng: parseFloat(row.longitude)
      } : null,
      expiryDate: row.expiry_date,
      weightKg: row.weight_kg == null ? null : Number(row.weight_kg),
      image_url: row.image_url,
      image: row.image_url,
      status: row.status,
      createdAt: row.created_at,
      organization: {
        id: row.organization_id,
        name: row.organization_name,
        avatar: row.organization_avatar
      }
    }

    res.json(announcement)
  } catch (error) {
    console.error('Get announcement error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Create announcement (organization only)
router.post('/', authenticate, requireRole(['organization']), [
  body('titleEn').notEmpty().withMessage('Title (English) is required'),
  body('descriptionEn').notEmpty().withMessage('Description (English) is required'),
  body('category').isIn(['bakery', 'vegetables', 'dairy', 'fruits', 'prepared']).withMessage('Valid category is required'),
  body('address').notEmpty().withMessage('Address is required'),
  body('latitude').optional({ values: 'null' }).isFloat({ min: -90, max: 90 }),
  body('longitude').optional({ values: 'null' }).isFloat({ min: -180, max: 180 }),
  body('expiryDate').isDate({ format: 'YYYY-MM-DD', strictMode: true }).withMessage('Valid expiry date is required')
], async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() })
    }

    const {
      titleEn,
      titleUk,
      descriptionEn,
      descriptionUk,
      category,
      address,
      latitude,
      longitude,
      expiryDate,
      imageUrl,
      weightKg
    } = req.body

    if (!validWeight(weightKg)) {
      return res.status(400).json({ message: 'Weight must be 0.001–999999.999 kg in whole grams' })
    }

    const result = await pool.query(
      `INSERT INTO announcements 
        (organization_id, title_en, title_uk, description_en, description_uk, category, address, latitude, longitude, expiry_date, image_url, weight_kg)
       SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12
       WHERE $10::date >= CURRENT_DATE
       RETURNING *`,
      [
        req.user.id,
        titleEn,
        titleUk || null,
        descriptionEn,
        descriptionUk || null,
        category,
        address,
        latitude ?? null,
        longitude ?? null,
        expiryDate,
        imageUrl || null,
        weightKg ?? null
      ]
    )

    if (!result.rowCount) return res.status(400).json({ message: 'Expiry date is in the past' })
    const announcement = result.rows[0]
    
    // Notify volunteers about new announcement
    try {
      const { notifyNewAnnouncement } = await import('../services/notifications.js')
      const volunteersResult = await pool.query(
        "SELECT id FROM users WHERE role = 'volunteer'"
      )
      const volunteerIds = volunteersResult.rows.map(row => row.id)
      
      if (volunteerIds.length > 0) {
        await notifyNewAnnouncement(volunteerIds, {
          id: announcement.id,
          title: titleEn
        })
      }
    } catch (notifError) {
      console.error('Notification error (non-critical):', notifError)
    }
    
    res.status(201).json({
      id: announcement.id,
      message: 'Announcement created successfully'
    })
  } catch (error) {
    console.error('Create announcement error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Update announcement
router.put('/:id', authenticate, requireRole(['organization']), async (req, res) => {
  try {
    const { id } = req.params
    const {
      titleEn,
      titleUk,
      descriptionEn,
      descriptionUk,
      category,
      address,
      latitude,
      longitude,
      expiryDate,
      imageUrl,
      weightKg
    } = req.body

    if (!validWeight(weightKg)) {
      return res.status(400).json({ message: 'Weight must be 0.001–999999.999 kg in whole grams' })
    }

    if ('status' in req.body) {
      return res.status(400).json({ message: 'Use the reservation workflow to change status' })
    }

    // Check ownership
    const checkResult = await pool.query(
      'SELECT organization_id FROM announcements WHERE id = $1',
      [id]
    )

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Announcement not found' })
    }

    if (checkResult.rows[0].organization_id !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' })
    }

    const result = await pool.query(
      `UPDATE announcements 
       SET title_en = COALESCE($1, title_en),
           title_uk = COALESCE($2, title_uk),
           description_en = COALESCE($3, description_en),
           description_uk = COALESCE($4, description_uk),
           category = COALESCE($5, category),
           address = COALESCE($6, address),
           latitude = COALESCE($7, latitude),
           longitude = COALESCE($8, longitude),
           expiry_date = COALESCE($9, expiry_date),
           image_url = COALESCE($10, image_url),
           weight_kg = CASE WHEN $12 THEN $13::numeric ELSE weight_kg END,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $11
       RETURNING *`,
      [
        titleEn,
        titleUk,
        descriptionEn,
        descriptionUk,
        category,
        address,
        latitude,
        longitude,
        expiryDate,
        imageUrl,
        id,
        weightKg !== undefined,
        weightKg ?? null
      ]
    )

    res.json({ message: 'Announcement updated successfully' })
  } catch (error) {
    console.error('Update announcement error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

// Delete announcement
router.delete('/:id', authenticate, requireRole(['organization']), async (req, res) => {
  try {
    const { id } = req.params

    // Check ownership
    const checkResult = await pool.query(
      'SELECT organization_id FROM announcements WHERE id = $1',
      [id]
    )

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Announcement not found' })
    }

    if (checkResult.rows[0].organization_id !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' })
    }

    await pool.query('DELETE FROM announcements WHERE id = $1', [id])
    res.json({ message: 'Announcement deleted successfully' })
  } catch (error) {
    console.error('Delete announcement error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router

