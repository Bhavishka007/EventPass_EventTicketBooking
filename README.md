# 🎟️ EventPass – Event Ticket Booking Platform

A full-stack MERN capstone project. Organisers publish events with ticket categories, attendees book tickets,
and the **remaining-seat count updates live** for everyone viewing the event (Socket.IO).

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express, Mongoose (MongoDB) |
| Auth | bcrypt (password hashing), jsonwebtoken (access + refresh tokens) |
| Real-time | socket.io (server) / socket.io-client (React) |
| Booking codes | Node.js core module `crypto` |
| Frontend | React 18 (Vite), react-router-dom, Fetch API, Context API |
| Config | dotenv |

## Features

- **Roles:** attendee, organiser, admin (RBAC middleware + role-protected React routes)
- **Event CRUD** with multiple ticket categories (price + capacity); organisers edit/delete only their own events
- **Booking** with an atomic availability check (no overselling, even with simultaneous buyers); **cancellation restores the seats**
- **Live seat count** through Socket.IO rooms (one room per event + one for the event list)
- **Unique booking code** (`EP-9F3A21C7`) generated with `crypto.randomBytes`
- **Organiser dashboard** – aggregation pipeline: tickets sold and revenue per event (updates live)
- **Admin panel** – list users, change roles, delete users, platform statistics (aggregation)
- JWT **access token (15 min) + refresh token (7 days)**; the React app refreshes silently and logout revokes the refresh token

## Project structure

```
backend/
  config/        db.js, socket.js
  models/        User.js, Event.js, Booking.js
  controllers/   authController, eventController, bookingController, adminController
  routes/        authRoutes, eventRoutes, bookingRoutes, adminRoutes
  middleware/    authMiddleware (protect), rbacMiddleware (authorize), errorHandler
  utils/         AppError, tokens, generateBookingCode
  seed.js        creates admin + demo users and events
  server.js
frontend/src/
  context/       AuthContext (login, logout, authFetch with auto-refresh), SocketContext
  components/    Navbar, ProtectedRoute (role aware), EventCard
  pages/         Home, EventDetails, Login, Register, BookingHistory, OrganiserDashboard, AdminPanel, NotFound
postman/         EventPass.postman_collection.json
```

## Getting started

Prerequisites: Node.js 18+ and a running MongoDB (local or Atlas).

```bash
# 1. Backend
cd backend
cp .env.example .env        # then edit the secrets (never commit .env)
npm install
npm run seed                # creates admin + demo data
npm run dev                 # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

The Vite dev server proxies `/api` and `/socket.io` to the backend, so no CORS setup is needed.

### Demo accounts (created by `npm run seed`)

| Role | Email | Password |
|---|---|---|
| Admin | admin@eventpass.com | Admin@123 |
| Organiser | organiser@eventpass.com | Organiser@123 |
| Attendee | attendee@eventpass.com | Attendee@123 |

Public registration can only create attendees and organisers. Admin accounts exist only through the seed script.

### Environment variables (`backend/.env`)

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 5000) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Signs access tokens |
| `JWT_REFRESH_SECRET` | Signs refresh tokens (must differ from `JWT_SECRET`) |
| `CLIENT_URL` | Optional – allowed Socket.IO origin if the frontend is not on `http://localhost:5173` |

## API

Base URL: `http://localhost:5000/api`. Protected routes need `Authorization: Bearer <accessToken>`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register (attendee / organiser) |
| POST | `/auth/login` | Public | Login → access + refresh token |
| POST | `/auth/refresh` | Public | New access token from a refresh token |
| POST | `/auth/logout` | Public | Revoke the refresh token |
| GET | `/auth/me` | Protected | Current user |
| GET | `/events` | Public | List events (`?search=&date=`) |
| GET | `/events/:id` | Public | Event details |
| POST | `/events` | Organiser, Admin | Create event |
| PUT | `/events/:id` | Owner, Admin | Update event |
| DELETE | `/events/:id` | Owner, Admin | Delete event (cancels its bookings) |
| GET | `/events/organiser/analytics` | Organiser, Admin | Tickets sold + revenue per event (aggregation) |
| POST | `/bookings` | Attendee | Book tickets |
| GET | `/bookings/my` | Protected | My bookings |
| PUT | `/bookings/:id/cancel` | Owner, Admin | Cancel booking, restore seats |
| GET | `/bookings/event/:eventId` | Organiser (own), Admin | Bookings of an event |
| GET | `/admin/users` | Admin | List users |
| PATCH | `/admin/users/:id/role` | Admin | Change role |
| DELETE | `/admin/users/:id` | Admin | Delete user |
| GET | `/admin/stats` | Admin | Platform statistics (aggregation) |

Socket.IO events: client → `joinEvent(id)`, `leaveEvent(id)`, `joinList`, `leaveList`; server → `seatUpdated {eventId, categoryName, availableSeats}`, `eventDeleted {eventId}`.

## Testing with Postman

Import `postman/EventPass.postman_collection.json`, make sure `npm run seed` has been run, then run the whole collection
in order with the Collection Runner (54 requests, 86 assertions). Tokens and ids are passed between requests automatically.

## Database design

- **User** – name, email (unique index), password (bcrypt hash), role, refreshTokenHashes
- **Event** – title, description, location, date, `organiserId → User`, categories[ {categoryName, price, capacity, availableSeats} ], totalSeats. Indexes: `date`, `organiserId`
- **Booking** – bookingCode (unique index), `userId → User`, `eventId → Event`, categoryName, ticketsBooked, totalAmount, status. Indexes: `bookingCode` (unique), `{userId, createdAt}`, `{eventId, status}`
