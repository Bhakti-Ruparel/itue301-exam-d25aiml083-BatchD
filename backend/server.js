require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');
const registerNotificationListener = require('./listeners/notificationListener');

async function startServer() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is required before starting the API.');
  }

  const port = Number(process.env.PORT || 5000);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid TCP port number.');
  }

  await connectDB();

  // Register the parcel-booked notification listener exactly once.
  // The listener is defined separately so that the route handler
  // only emits the event without waiting for the two-second delay.
  registerNotificationListener();

  return app.listen(port, () => {
    console.log(`SwiftParcel API listening on port ${port}.`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Unable to start SwiftParcel API:', error.message);
    process.exitCode = 1;
  });
}

module.exports = startServer;
