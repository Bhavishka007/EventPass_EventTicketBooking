const express = require('express');
const router = express.Router();
const {
  createBooking,
  getMyBookings,
  cancelBooking,
  getEventBookings,
} = require('../controllers/bookingController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/rbacMiddleware');

// All booking routes are protected
router.use(protect);

// Attendee routes
router.post('/', authorize('attendee', 'admin'), createBooking);
router.get('/my', getMyBookings);

// Cancel a booking
router.put('/:id/cancel', cancelBooking);

// Organiser / admin: view all bookings for an event
router.get('/event/:eventId', authorize('organiser', 'admin'), getEventBookings);

module.exports = router;
