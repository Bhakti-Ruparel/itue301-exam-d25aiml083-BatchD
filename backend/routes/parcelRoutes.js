const express = require('express');
const { randomBytes } = require('node:crypto');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const parcelEvents = require('../events/parcelEvents');

const router = express.Router();
const parcelStatusFlow = [
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
];

async function generateTrackingId() {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const trackingId = `SP${randomBytes(8).toString('hex').toUpperCase()}`;
    const alreadyExists = await Parcel.exists({ trackingId });

    if (!alreadyExists) {
      return trackingId;
    }
  }

  throw new Error('Unable to allocate a unique tracking ID.');
}

router.post(
  '/',
  authGuard,
  authorize('customer'),
  validateParcel,
  async (req, res) => {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;
    const originHub = await Hub.findById(originHubId);

    if (!originHub || !originHub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'The selected origin hub is unavailable.',
      });
    }

    const baseCharge = 50 + 20 * weightKg;
    const charge = Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge);
    const trackingId = await generateTrackingId();
    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId,
      destinationCity: destinationCity.trim(),
      weightKg,
      serviceType,
      charge,
    });

    // Load the authenticated customer's email from the database.
    // Never trust a client-supplied email value.
    const customer = await Customer.findById(req.user.id).select('email');
    const customerEmail = customer ? customer.email : 'unknown';

    // Emit the event AFTER the parcel is successfully saved.
    // The notification listener handles this asynchronously — the route does
    // NOT await the notification, so the HTTP 201 response is returned
    // immediately without waiting for the two-second SMS delay.
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail,
    });

    return res.status(201).json({
      success: true,
      parcel,
    });
  },
);

router.get('/my', authGuard, authorize('customer'), async (req, res) => {
  const parcels = await Parcel.find({ customerId: req.user.id })
    .sort({ createdAt: -1 })
    .populate('originHubId', 'name city');

  return res.json({ success: true, parcels });
});

router.patch('/:id/cancel', authGuard, authorize('customer'), async (req, res) => {
  const parcel = await Parcel.findById(req.params.id);

  if (!parcel) {
    return res.status(404).json({
      success: false,
      message: 'Parcel not found.',
    });
  }

  if (parcel.customerId.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: 'You can only cancel your own parcels.',
    });
  }

  if (parcel.status !== 'booked') {
    return res.status(400).json({
      success: false,
      message: 'Only booked parcels can be cancelled.',
    });
  }

  parcel.status = 'cancelled';
  await parcel.save();

  return res.json({ success: true, parcel });
});

router.patch('/:id/status', authGuard, authorize('agent'), async (req, res) => {
  const parcel = await Parcel.findById(req.params.id);

  if (!parcel) {
    return res.status(404).json({
      success: false,
      message: 'Parcel not found.',
    });
  }

  const currentStatusIndex = parcelStatusFlow.indexOf(parcel.status);
  const expectedNextStatus =
    currentStatusIndex >= 0 && currentStatusIndex < parcelStatusFlow.length - 1
      ? parcelStatusFlow[currentStatusIndex + 1]
      : null;

  if (!expectedNextStatus || req.body?.status !== expectedNextStatus) {
    return res.status(400).json({
      success: false,
      message: 'Parcel status must move to the next valid state.',
      nextStatus: expectedNextStatus || null,
    });
  }

  parcel.status = expectedNextStatus;
  await parcel.save();

  return res.json({ success: true, parcel });
});

module.exports = router;
