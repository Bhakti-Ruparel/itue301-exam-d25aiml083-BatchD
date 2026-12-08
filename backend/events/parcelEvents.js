const { EventEmitter } = require('node:events');

/**
 * Custom event emitter for parcel lifecycle events.
 *
 * Extending EventEmitter gives SwiftParcel a named class that is easy to
 * identify in logs and tests.  One shared instance is exported so every
 * module in the same Node.js process shares the same emitter.
 *
 * Event: 'parcel-booked'
 *   Payload: { trackingId, destinationCity, customerEmail }
 */
class ParcelEventEmitter extends EventEmitter {}

const parcelEvents = new ParcelEventEmitter();

module.exports = parcelEvents;
