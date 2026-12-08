const mongoose = require('mongoose');

const parcelSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: [true, 'Tracking ID is required.'],
      unique: true,
      trim: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: [true, 'Customer is required.'],
      validate: {
        validator: (value) => mongoose.isValidObjectId(value),
        message: 'Customer ID must be a valid ObjectId.',
      },
    },
    originHubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hub',
      required: [true, 'Origin hub is required.'],
      validate: {
        validator: (value) => mongoose.isValidObjectId(value),
        message: 'Origin hub ID must be a valid ObjectId.',
      },
    },
    destinationCity: {
      type: String,
      required: [true, 'Destination city is required.'],
      trim: true,
    },
    weightKg: {
      type: Number,
      required: [true, 'Parcel weight is required.'],
      min: [0.1, 'Parcel weight must be at least 0.1 kg.'],
      max: [30, 'Parcel weight must not exceed 30 kg.'],
    },
    serviceType: {
      type: String,
      enum: ['standard', 'express'],
      default: 'standard',
      trim: true,
    },
    charge: {
      type: Number,
      required: [true, 'Parcel charge is required.'],
      min: [0, 'Parcel charge cannot be negative.'],
    },
    status: {
      type: String,
      enum: ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'],
      default: 'booked',
      trim: true,
    },
  },
  { timestamps: true },
);

parcelSchema.index({ customerId: 1, createdAt: -1 });

module.exports = mongoose.model('Parcel', parcelSchema, 'Parcel');
