const Event = require('../models/Event');
const mongoose = require('mongoose');

// @desc    Get all events (with optional search/filter)
// @route   GET /api/events
// @access  Public
const getAllEvents = async (req, res, next) => {
  try {
    const { search, date } = req.query;
    const filter = {};

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
      ];
    }
    if (date) {
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);
      filter.date = { $gte: start, $lte: end };
    }

    const events = await Event.find(filter)
      .populate('organiserId', 'name email')
      .sort({ date: 1 });

    res.status(200).json({ success: true, count: events.length, events });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single event by ID
// @route   GET /api/events/:id
// @access  Public
const getEventById = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).populate(
      'organiserId',
      'name email'
    );
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }
    res.status(200).json({ success: true, event });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new event
// @route   POST /api/events
// @access  Private (organiser, admin)
const createEvent = async (req, res, next) => {
  try {
    const { title, description, location, date, categories } = req.body;

    if (!title || !description || !location || !date || !categories) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    // Compute totalSeats from categories
    const totalSeats = categories.reduce((sum, cat) => sum + (cat.capacity || 0), 0);

    // Set availableSeats = capacity for new events
    const processedCategories = categories.map((cat) => ({
      ...cat,
      availableSeats: cat.capacity,
    }));

    const event = await Event.create({
      title,
      description,
      location,
      date,
      organiserId: req.user._id,
      categories: processedCategories,
      totalSeats,
    });

    res.status(201).json({ success: true, message: 'Event created successfully.', event });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an event
// @route   PUT /api/events/:id
// @access  Private (organiser who owns event, admin)
const updateEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    // Only the organiser who created it or admin can update
    if (
      event.organiserId.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this event.' });
    }

    const { title, description, location, date, categories } = req.body;

    if (categories) {
      req.body.totalSeats = categories.reduce((sum, cat) => sum + (cat.capacity || 0), 0);
    }

    const updatedEvent = await Event.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    res.status(200).json({ success: true, message: 'Event updated.', event: updatedEvent });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete an event
// @route   DELETE /api/events/:id
// @access  Private (organiser who owns event, admin)
const deleteEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found.' });
    }

    if (
      event.organiserId.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this event.' });
    }

    await event.deleteOne();
    res.status(200).json({ success: true, message: 'Event deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

// @desc    Get organiser analytics (aggregation pipeline)
// @route   GET /api/events/organiser/analytics
// @access  Private (organiser)
const getOrganiserAnalytics = async (req, res, next) => {
  try {
    const organiserId = new mongoose.Types.ObjectId(req.user._id);

    const analytics = await Event.aggregate([
      // Stage 1: Filter events owned by the logged-in organiser
      { $match: { organiserId } },

      // Stage 2: Lookup bookings for each event
      {
        $lookup: {
          from: 'bookings',
          localField: '_id',
          foreignField: 'eventId',
          as: 'bookings',
        },
      },

      // Stage 3: Unwind bookings array (preserveNullAndEmpty for events with no bookings)
      {
        $unwind: {
          path: '$bookings',
          preserveNullAndEmpty: true,
        },
      },

      // Stage 4: Group by event, summing tickets and revenue (only confirmed bookings)
      {
        $group: {
          _id: '$_id',
          title: { $first: '$title' },
          date: { $first: '$date' },
          location: { $first: '$location' },
          totalSeats: { $first: '$totalSeats' },
          totalTicketsSold: {
            $sum: {
              $cond: [
                { $eq: ['$bookings.status', 'confirmed'] },
                '$bookings.ticketsBooked',
                0,
              ],
            },
          },
          totalRevenue: {
            $sum: {
              $cond: [
                { $eq: ['$bookings.status', 'confirmed'] },
                '$bookings.totalAmount',
                0,
              ],
            },
          },
        },
      },

      // Stage 5: Project final shape
      {
        $project: {
          _id: 1,
          title: 1,
          date: 1,
          location: 1,
          totalSeats: 1,
          totalTicketsSold: 1,
          totalRevenue: 1,
        },
      },

      // Stage 6: Sort by date
      { $sort: { date: 1 } },
    ]);

    res.status(200).json({ success: true, analytics });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  getOrganiserAnalytics,
};
