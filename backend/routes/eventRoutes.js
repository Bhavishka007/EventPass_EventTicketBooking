const express = require('express');
const router = express.Router();
const {
  getAllEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  getOrganiserAnalytics,
} = require('../controllers/eventController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/rbacMiddleware');

// Public routes
router.get('/', getAllEvents);

// Protected: organiser analytics — must come BEFORE /:id to avoid conflict
router.get('/organiser/analytics', protect, authorize('organiser', 'admin'), getOrganiserAnalytics);

router.get('/:id', getEventById);

// Protected: organiser / admin
router.post('/', protect, authorize('organiser', 'admin'), createEvent);
router.put('/:id', protect, authorize('organiser', 'admin'), updateEvent);
router.delete('/:id', protect, authorize('organiser', 'admin'), deleteEvent);

module.exports = router;
