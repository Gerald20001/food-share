import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

// Import routes
import authRoutes from './routes/auth.js'
import userRoutes from './routes/users.js'
import announcementRoutes from './routes/announcements.js'
import reservationRoutes from './routes/reservations.js'
import uploadRoutes from './routes/upload.js'
import reviewRoutes from './routes/reviews.js'
import notificationRoutes from './routes/notifications.js'
import adminRoutes from './routes/admin.js'
import badgeRoutes from './routes/badges.js'
import publicRoutes from './routes/public.js'

dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const app = express()
app.disable('x-powered-by')

// Middleware
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173'
app.use(cors({
  origin: frontendUrl,
  credentials: true
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Serve uploaded files
app.use('/uploads', (req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff')
  res.set('Content-Security-Policy', "default-src 'none'")
  next()
}, express.static(process.env.UPLOAD_DIR || join(__dirname, 'uploads')))

// Routes
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/announcements', announcementRoutes)
app.use('/api/reservations', reservationRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/reviews', reviewRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/badges', badgeRoutes)
app.use('/api/public', publicRoutes)

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Food Share API is running' })
})

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  })
})

export default app
