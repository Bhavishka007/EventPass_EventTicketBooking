const crypto = require('crypto');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const { getIO } = require('../config/socket');

// Helper: generate unique booking code
const generateBookingCode = () =>
  crypto.randomBytes(4).toString('hex').toUpperCase();

// @desc    Create a new booking
// @route   POST /api/bookings
// @access  Private (attendee)
const createBooking = async (req, res, next) => {
  try {
    const { eventId, categoryName, ticketsBooked } = req.body;

    if (!eventId || !categoryName || !ticketsBooked) {
      return res.status(400).json({
        success: false,
        message: 'eventId, categoryName, and ticketsBooked are required.',
      });
    }

    const tickets = parseInt(ticketsBooked, 10);
    if (isNaN(tickets) || tickets < 1) {
      return res.status(400).json({ success: false, message: 'ticketsBooked must be at least 1.' });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    // Find the requested category
    const categoryIndex = event.categories.findIndex(
      (c) => c.categoryName === categoryName
    );
    if (categoryIndex === -1) {
      return res.status(404).json({ success: false, message: `Category '${categoryName}' not found in this event.` });
    }

    const category = event.categories[categoryIndex];

    if (category.availableSeats < tickets) {
      return res.status(400).json({
        success: false,
        message: `Only ${category.availableSeats} seat(s) available in '${categoryName}'.`,
      });
    }

    // Deduct seats
    event.categories[categoryIndex].availableSeats -= tickets;
    await event.save();

    const totalAmount = category.price * tickets;
    const bookingCode = generateBookingCode();

    const booking = await Booking.create({
      bookingCode,
      userId: req.user._id,
      eventId,
      categoryName,
      ticketsBooked: tickets,
      totalAmount,
      status: 'confirmed',
    });

    // Emit real-time seat update to all connected clients
    getIO().emit('seatUpdated', { eventId, categoryName, availableSeats: event.categories[categoryIndex].availableSeats });

    res.status(201).json({
      success: true,
      message: 'Booking confirmed!',
      booking,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user's booking history
// @route   GET /api/bookings/my
// @access  Private
const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ userId: req.user._id })
      .populate('eventId', 'title location date')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: bookings.length, bookings });
  } catch (error) {
    next(error);
  }
};

// @desc    Cancel a booking
// @route   PUT /api/bookings/:id/cancel
// @access  Private (booking owner or admin)
const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }

    // Only the booking owner or admin can cancel
    if (
      booking.userId.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this booking.' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Booking is already cancelled.' });
    }

    // Restore seats in event
    const event = await Event.findById(booking.eventId);
    if (event) {
      const categoryIndex = event.categories.findIndex(
        (c) => c.categoryName === booking.categoryName
      );
      if (categoryIndex !== -1) {
        event.categories[categoryIndex].availableSeats += booking.ticketsBooked;
        await event.save();

        // Emit real-time seat update
        getIO().emit('seatUpdated', {
          eventId: booking.eventId,
          categoryName: booking.categoryName,
          availableSeats: event.categories[categoryIndex].availableSeats,
        });
      }
    }

    booking.status = 'cancelled';
    await booking.save();

    res.status(200).json({ success: true, message: 'Booking cancelled.', booking });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all bookings for a specific event (organiser/admin)
// @route   GET /api/bookings/event/:eventId
// @access  Private (organiser, admin)
const getEventBookings = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    // Organiser can only see bookings for their own events
    if (
      req.user.role === 'organiser' &&
      event.organiserId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const bookings = await Booking.find({ eventId: req.params.eventId })
      .populate('userId', 'name email')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: bookings.length, bookings });
  } catch (error) {
    next(error);
  }
};

module.exports = { createBooking, getMyBookings, cancelBooking, getEventBookings };
