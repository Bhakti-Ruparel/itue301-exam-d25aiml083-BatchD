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
    },
    originHubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hub',
      required: [true, 'Origin hub is required.'],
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
    },
  },
  { timestamps: true },
);

parcelSchema.index({ customerId: 1, createdAt: -1 });

module.exports = mongoose.model('Parcel', parcelSchema, 'Parcel');
