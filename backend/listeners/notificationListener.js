const parcelEvents = require('../events/parcelEvents');

/**
 * Registers the parcel-booked notification listener on the shared emitter.
 *
 * Call this function exactly once from server.js.  Calling it a second time
 * would add a duplicate listener, which is why registration is guarded with
 * a simple flag.
 *
 * The listener is intentionally fire-and-forget: the POST /api/v1/parcels
 * route emits the event and returns HTTP 201 immediately.  The two-second
 * delay happens inside this listener, completely outside the HTTP response
 * cycle.
 */

let registered = false;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function registerNotificationListener() {
  if (registered) {
    console.warn('[NOTIFY] registerNotificationListener called more than once — skipping duplicate registration.');
    return;
  }

  parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, customerEmail }) => {
    const startTime = new Date().toISOString();
    console.log(`[NOTIFY] start | trackingId: ${trackingId} | customer: ${customerEmail} | timestamp: ${startTime}`);

    try {
      // Simulate a two-second SMS dispatch (no real provider).
      await delay(2000);

      const doneTime = new Date().toISOString();
      console.log(
        `[NOTIFY] done  | trackingId: ${trackingId} | SMS sent to ${customerEmail} | destination: ${destinationCity} | timestamp: ${doneTime}`,
      );
    } catch (error) {
      // A notification failure must never crash the server or fail the booking.
      console.error(`[NOTIFY] error | trackingId: ${trackingId} | ${error.message}`);
    }
  });

  registered = true;
  console.log('[NOTIFY] Notification listener registered.');
}

// Exported so tests can inspect the registration flag without re-registering.
registerNotificationListener._isRegistered = () => registered;

module.exports = registerNotificationListener;
