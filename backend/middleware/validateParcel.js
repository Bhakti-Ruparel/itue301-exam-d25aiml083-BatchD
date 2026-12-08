const mongoose = require('mongoose');

const allowedServiceTypes = ['standard', 'express'];

function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};
  const errors = [];

  if (
    typeof originHubId !== 'string' ||
    !mongoose.isValidObjectId(originHubId.trim())
  ) {
    errors.push('A valid origin hub ID is required.');
  }

  if (typeof destinationCity !== 'string' || !destinationCity.trim()) {
    errors.push('Destination city is required.');
  }

  if (
    typeof weightKg !== 'number' ||
    !Number.isFinite(weightKg) ||
    weightKg < 0.1 ||
    weightKg > 30
  ) {
    errors.push('Weight must be a number from 0.1 to 30 kg.');
  }

  if (!allowedServiceTypes.includes(serviceType)) {
    errors.push('Service type must be standard or express.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Parcel details are invalid.',
      errors,
    });
  }

  return next();
}

module.exports = validateParcel;
