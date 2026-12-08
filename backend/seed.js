require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Hub = require('./models/Hub');

const seedHubRecords = [
  {
    name: 'Ahmedabad Central',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Vadodara Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: true,
  },
  {
    name: 'Surat Hub',
    city: 'Surat',
    pincode: '395003',
    isOperational: false,
  },
];

async function seedHubs() {
  const outcomes = [];

  for (const hub of seedHubRecords) {
    const result = await Hub.updateOne(
      { name: hub.name, city: hub.city, pincode: hub.pincode },
      { $set: { isOperational: hub.isOperational } },
      { upsert: true, runValidators: true },
    );

    outcomes.push({
      name: hub.name,
      inserted: result.upsertedCount === 1,
    });
  }

  return outcomes;
}

async function runSeed() {
  try {
    await connectDB();
    const outcomes = await seedHubs();
    const insertedCount = outcomes.filter((outcome) => outcome.inserted).length;
    console.log(
      `Hub seed completed: ${insertedCount} inserted, ${outcomes.length - insertedCount} already present.`,
    );
  } catch (error) {
    console.error('Hub seeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  runSeed().catch((error) => {
    console.error('Unable to close the seed database connection:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { seedHubs, seedHubRecords };
