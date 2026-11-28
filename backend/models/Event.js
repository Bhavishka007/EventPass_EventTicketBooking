const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema(
  {
    categoryName: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    capacity: { type: Number, required: true, min: 1 },
    availableSeats: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
    },
    date: {
      type: Date,
      required: [true, 'Event date is required'],
    },
    organiserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    categories: {
      type: [categorySchema],
      validate: {
        validator: (arr) => arr.length > 0,
        message: 'At least one category is required',
      },
    },
    totalSeats: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  { timestamps: true }
);

// Indexes for efficient querying
eventSchema.index({ date: 1 });
eventSchema.index({ organiserId: 1 });

module.exports = mongoose.model('Event', eventSchema);
