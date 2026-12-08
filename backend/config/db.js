const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');

async function connectDB() {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI is required to connect to MongoDB.');
  }

  await mongoose.connect(mongoUri);
  await Customer.init();
  await Hub.init();
  await Parcel.init();
  console.log('Connected to MongoDB; schema indexes are ready.');
}

module.exports = connectDB;
