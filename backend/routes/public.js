import express from 'express'
import pool from '../config/database.js'

const router = express.Router()

// Public statistics for homepage
router.get('/stats', async (req, res) => {
  try {
    const [
      usersStats,
      announcementsStats,
      reservationsStats,
      monthlyStats
    ] = await Promise.all([
      // Total users
      pool.query(`
        SELECT 
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE role = 'volunteer') as volunteers,
          COUNT(*) FILTER (WHERE role = 'organization') as organizations
        FROM users
      `),
      
      // Total announcements
      pool.query(`
        SELECT 
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE status = 'active' AND expiry_date >= CURRENT_DATE) as active,
          COUNT(*) FILTER (WHERE status = 'completed') as completed
        FROM announcements
      `),
      
      // Total completed reservations
      pool.query(`
        SELECT 
          COUNT(*) FILTER (WHERE status = 'completed') as total_completed,
          SUM(collected_weight_kg) FILTER (WHERE status = 'completed') AS recorded_kg,
          COUNT(*) FILTER (WHERE status = 'completed') as completed
        FROM reservations
      `),
      
      // Monthly statistics for chart (last 7 months)
      pool.query(`
        SELECT 
          DATE_TRUNC('month', created_at) as month,
          COUNT(*) as count
        FROM announcements
        WHERE created_at >= DATE_TRUNC('month', NOW()) - INTERVAL '6 months'
        GROUP BY DATE_TRUNC('month', created_at)
        ORDER BY month ASC
      `)
    ])

    // Format monthly data for chart
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const chartData = monthlyStats.rows.map(row => ({
      month: months[new Date(row.month).getMonth()],
      count: parseInt(row.count)
    }))

    res.json({
      users: {
        total: parseInt(usersStats.rows[0].total),
        volunteers: parseInt(usersStats.rows[0].volunteers),
        organizations: parseInt(usersStats.rows[0].organizations)
      },
      announcements: {
        total: parseInt(announcementsStats.rows[0].total),
        active: parseInt(announcementsStats.rows[0].active),
        completed: parseInt(announcementsStats.rows[0].completed)
      },
      reservations: {
        recordedKg: reservationsStats.rows[0].recorded_kg == null
          ? null : Number(reservationsStats.rows[0].recorded_kg),
        total_completed: parseInt(reservationsStats.rows[0].total_completed),
        completed: parseInt(reservationsStats.rows[0].completed)
      },
      chartData: chartData.map(d => d.count),
      chartLabels: chartData.map(d => d.month)
    })
  } catch (error) {
    console.error('Public stats error:', error)
    res.status(500).json({ message: 'Server error' })
  }
})

export default router

