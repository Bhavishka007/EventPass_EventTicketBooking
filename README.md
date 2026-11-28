<div align="center">

# 🎟️ EventPass
### Event Ticket Booking Platform

[![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Express.js](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Socket.io](https://img.shields.io/badge/Socket.io-010101?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io/)
[![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)](https://jwt.io/)

**A full-stack MERN capstone project for browsing, booking, and managing event tickets in real time.**

[Features](#-features) • [Tech Stack](#-tech-stack) • [Getting Started](#-getting-started) • [API Docs](#-api-endpoints) • [Screenshots](#-project-structure)

</div>

---

## 📌 About The Project

**EventPass** is a production-ready, full-stack event ticket booking platform built with the MERN stack. It supports three user roles — Attendees, Organisers, and Admins — with real-time seat availability updates powered by **Socket.IO**, secure authentication via **JWT (Access + Refresh tokens)**, and an **Organiser Analytics Dashboard** backed by MongoDB Aggregation Pipelines.

---

## ✨ Features

### 👤 Authentication & Authorization
- 🔐 Secure **JWT Authentication** with Access Token (15m) + Refresh Token (7d)
- 🔑 **Role-Based Access Control (RBAC)** — `attendee`, `organiser`, `admin`
- 🔒 Passwords hashed with **bcryptjs**

### 🎪 Event Management
- 📋 Browse all upcoming events with **search & date filter**
- 🎫 Multi-category tickets per event (VIP, General, etc.) with individual pricing & capacity
- ➕ Organisers can **create, update, and delete** their events

### 🎟️ Ticket Booking
- ✅ Book tickets by selecting category & quantity
- 🔖 Auto-generated **unique Booking Code** (via Node.js `crypto`)
- ❌ Cancel bookings with automatic **seat restoration**
- 📋 Full **Booking History** for every user

### ⚡ Real-Time Updates
- 🔴 **Live seat count updates** using Socket.IO — no page refresh needed
- Seat availability updates instantly for all connected users on every booking or cancellation

### 📊 Organiser Dashboard
- Analytics powered by **MongoDB Aggregation Pipeline** (`$lookup` → `$unwind` → `$group` → `$project`)
- View **total tickets sold** and **total revenue** per event
- Create new events directly from the dashboard

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Vite, React Router v6 |
| **Backend** | Node.js, Express.js (MVC Pattern) |
| **Database** | MongoDB, Mongoose ODM |
| **Real-Time** | Socket.IO (WebSockets) |
| **Auth** | JWT (Access + Refresh Tokens), bcryptjs |
| **Styling** | Pure CSS (Custom Dark Theme) |
| **API Calls** | Native Fetch API |

---

## 📁 Project Structure

```
eventpass-ticket-booking/
│
├── backend/
│   ├── config/
│   │   ├── db.js               # MongoDB connection
│   │   └── socket.js           # Socket.IO initialization
│   ├── controllers/
│   │   ├── authController.js   # Register, Login, Refresh, Me
│   │   ├── eventController.js  # CRUD + Aggregation Analytics
│   │   └── bookingController.js# Book, Cancel, History
│   ├── middleware/
│   │   ├── authMiddleware.js   # JWT protect middleware
│   │   ├── rbacMiddleware.js   # Role-based access control
│   │   └── errorHandler.js     # Centralized error handler
│   ├── models/
│   │   ├── User.js             # User schema (name, email, role)
│   │   ├── Event.js            # Event schema (categories, seats)
│   │   └── Booking.js          # Booking schema (bookingCode, status)
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── eventRoutes.js
│   │   └── bookingRoutes.js
│   ├── .env                    # Environment variables (not committed)
│   ├── package.json
│   └── server.js               # Express + Socket.IO server
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   ├── EventCard.jsx
    │   │   └── ProtectedRoute.jsx
    │   ├── context/
    │   │   ├── AuthContext.jsx  # Auth state + localStorage
    │   │   └── SocketContext.jsx# Single Socket.IO instance
    │   ├── pages/
    │   │   ├── Home.jsx         # Event listing + real-time seats
    │   │   ├── EventDetails.jsx # Event info + booking form
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   ├── BookingHistory.jsx
    │   │   └── OrganiserDashboard.jsx
    │   ├── App.jsx
    │   └── main.jsx
    ├── index.html
    ├── vite.config.js
    └── package.json
```

---

## 🚀 Getting Started

### Prerequisites

Make sure you have the following installed:
- [Node.js](https://nodejs.org/) v18+
- [MongoDB](https://www.mongodb.com/try/download/community) (local) or a [MongoDB Atlas](https://www.mongodb.com/atlas) URI
- npm v9+

---

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/eventpass-ticket-booking.git
cd eventpass-ticket-booking
```

---

### 2️⃣ Setup Backend

```bash
cd backend
npm install
```

Create a `.env` file inside `backend/`:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/eventpass
JWT_SECRET=supersecretkey_eventpass_123
JWT_REFRESH_SECRET=superrefreshsecretkey_eventpass_456
```

Start the backend server:

```bash
npm run dev
```

> Server runs on **http://localhost:5000**

---

### 3️⃣ Setup Frontend

```bash
cd ../frontend
npm install
npm run dev
```

> App runs on **http://localhost:5173**

---

### ✅ You're all set!

Open [http://localhost:5173](http://localhost:5173) in your browser.

| Role | How to access |
|---|---|
| **Attendee** | Register with role `attendee` → Browse & Book |
| **Organiser** | Register with role `organiser` → Dashboard → Create Events |
| **Admin** | Manually set `role: "admin"` in MongoDB |

---

## 🌐 API Endpoints

### 🔐 Auth Routes — `/api/auth`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/register` | Public | Register new user |
| `POST` | `/login` | Public | Login & get tokens |
| `POST` | `/refresh` | Public | Refresh access token |
| `GET` | `/me` | Private | Get logged-in user |

### 🎪 Event Routes — `/api/events`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/` | Public | Get all events (search, date filter) |
| `GET` | `/:id` | Public | Get single event |
| `POST` | `/` | Organiser/Admin | Create event |
| `PUT` | `/:id` | Organiser/Admin | Update event |
| `DELETE` | `/:id` | Organiser/Admin | Delete event |
| `GET` | `/organiser/analytics` | Organiser/Admin | Aggregation analytics |

### 🎟️ Booking Routes — `/api/bookings`

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/` | Attendee | Create booking |
| `GET` | `/my` | Private | My booking history |
| `PUT` | `/:id/cancel` | Private | Cancel booking |
| `GET` | `/event/:eventId` | Organiser/Admin | All bookings for an event |

---

## ⚙️ Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Backend server port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017/eventpass` |
| `JWT_SECRET` | Secret for access token signing | — |
| `JWT_REFRESH_SECRET` | Secret for refresh token signing | — |

> ⚠️ **Never commit your `.env` file.** It is listed in `.gitignore`.

---

## 🔑 Key Implementation Highlights

### Unique Booking Code (Node.js crypto)
```js
const generateBookingCode = () =>
  crypto.randomBytes(4).toString('hex').toUpperCase();
// Output: "A3F2B1C9"
```

### Real-Time Seat Update (Socket.IO)
```js
// Server emits on every booking / cancellation
getIO().emit('seatUpdated', { eventId, categoryName, availableSeats });

// Client listens and updates UI instantly
socket.on('seatUpdated', ({ eventId, categoryName, availableSeats }) => {
  // update React state without page refresh
});
```

### MongoDB Aggregation Pipeline
```js
Event.aggregate([
  { $match: { organiserId } },
  { $lookup: { from: 'bookings', localField: '_id', foreignField: 'eventId', as: 'bookings' }},
  { $unwind: { path: '$bookings', preserveNullAndEmpty: true }},
  { $group: { _id: '$_id', title: { $first: '$title' },
      totalTicketsSold: { $sum: '$bookings.ticketsBooked' },
      totalRevenue: { $sum: '$bookings.totalAmount' }}},
  { $project: { title: 1, totalTicketsSold: 1, totalRevenue: 1 }}
]);
```

---

## 👨‍💻 Author

Built with ❤️ as a **Full-Stack MERN Capstone Project**

---

<div align="center">

⭐ **If you found this project helpful, please give it a star!** ⭐

</div>
