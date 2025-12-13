# Food Share - Setup Guide

## Quick Start

### 1. Backend Setup

```bash
cd backend
npm install
```

Create PostgreSQL database:
```sql
CREATE DATABASE foodshare;
```

Create `.env` file:
```env
PORT=3000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_NAME=foodshare
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRES_IN=7d
```

Initialize database:
```bash
node database/init.js
```

Start backend:
```bash
npm run dev
```

### 2. Frontend Setup

```bash
npm install
```

Create `.env` file (optional):
```env
VITE_API_URL=http://localhost:3000/api
```

Start frontend:
```bash
npm run dev
```

## Database Setup

1. Install PostgreSQL
2. Create database: `CREATE DATABASE foodshare;`
3. Run `node backend/database/init.js` to create tables

## Features Implemented

✅ Backend API with PostgreSQL
✅ JWT Authentication
✅ Multilingual support (EN/UK)
✅ Language switcher in navbar
✅ Map preview in announcement details
✅ Full CRUD for announcements
✅ Reservation system with approval workflow
✅ User profiles
✅ Role-based access control

## API Endpoints

All endpoints are prefixed with `/api`

- `POST /auth/register` - Register
- `POST /auth/login` - Login
- `GET /auth/me` - Get current user
- `GET /announcements` - List announcements
- `GET /announcements/:id` - Get announcement
- `POST /announcements` - Create (org only)
- `PUT /announcements/:id` - Update (org only)
- `DELETE /announcements/:id` - Delete (org only)
- `GET /reservations/organization` - Get org reservations
- `GET /reservations/volunteer` - Get volunteer bookings
- `POST /reservations` - Create reservation
- `POST /reservations/:id/approve` - Approve
- `POST /reservations/:id/reject` - Reject
- `POST /reservations/:id/complete` - Complete
- `DELETE /reservations/:id` - Cancel
- `GET /users/:id` - Get profile
- `PUT /users/:id` - Update profile

## Language Support

- English (en) - default
- Ukrainian (uk)
- Language preference saved in user profile
- All UI text translated
- API returns content in selected language

## Next Steps

1. Add file upload for images
2. Add email notifications
3. Add reviews/ratings system
4. Add search by location (geocoding)
5. Add push notifications

