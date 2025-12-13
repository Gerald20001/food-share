# Food Share Backend

Backend API for Food Share platform built with Node.js, Express, and PostgreSQL.

## Setup

1. Install PostgreSQL and create a database:
```sql
CREATE DATABASE foodshare;
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file from `.env.example`:
```bash
cp .env.example .env
```

4. Update `.env` with your database credentials:
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=foodshare
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your-secret-key
```

5. Initialize database schema:
```bash
node database/init.js
```

6. Start the server:
```bash
npm run dev
```

The API will be available at `http://localhost:3000`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Announcements
- `GET /api/announcements` - Get all announcements (with filters)
- `GET /api/announcements/:id` - Get single announcement
- `POST /api/announcements` - Create announcement (organization only)
- `PUT /api/announcements/:id` - Update announcement (organization only)
- `DELETE /api/announcements/:id` - Delete announcement (organization only)

### Reservations
- `GET /api/reservations/organization` - Get organization's reservations
- `GET /api/reservations/volunteer` - Get volunteer's bookings
- `POST /api/reservations` - Create reservation
- `POST /api/reservations/:id/approve` - Approve reservation
- `POST /api/reservations/:id/reject` - Reject reservation
- `POST /api/reservations/:id/complete` - Complete reservation
- `DELETE /api/reservations/:id` - Cancel reservation

### Users
- `GET /api/users/:id` - Get user profile
- `PUT /api/users/:id` - Update user profile
- `POST /api/users/:id/change-password` - Change password

## Database Schema

- **users** - User accounts (volunteers and organizations)
- **organizations** - Additional organization information
- **announcements** - Food announcements with multilingual support
- **reservations** - Volunteer reservations/requests

## Features

- JWT authentication
- PostgreSQL database
- Multilingual support (English/Ukrainian)
- Role-based access control
- File upload support (ready for implementation)

