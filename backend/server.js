import app from './app.js'

if (!process.env.JWT_SECRET?.trim()) {
  throw new Error('Set JWT_SECRET in backend/.env before starting the API')
}

const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`)
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`)
})

