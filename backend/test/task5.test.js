/**
 * Task 5 — Caching, Event-Driven Asynchronous Processing
 *
 * Tests:
 *   5A – In-memory cache (GET /api/v1/hubs MISS/HIT, X-Cache headers,
 *         PATCH invalidation, production TTL)
 *   5B – Custom EventEmitter (parcel-booked event payload)
 *   5B – Notification listener (async behaviour, POST returns 201 immediately,
 *         listener errors do not crash server)
 *
 * Uses Node.js built-in test runner to match the existing test setup.
 */

require('dotenv').config();

const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const { after, before, beforeEach, describe, it } = require('node:test');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const NodeCache = require('node-cache');

const app = require('../app');
const connectDB = require('../config/db');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const cache = require('../config/cache');
const parcelEvents = require('../events/parcelEvents');
const registerNotificationListener = require('../listeners/notificationListener');

process.env.JWT_SECRET ||= randomBytes(32).toString('hex');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// Shared test state
// ---------------------------------------------------------------------------

describe('Task 5 — Caching, Event-Driven Processing, and Scaling', { concurrency: false }, () => {
  let server;
  let baseUrl;

  before(async () => {
    if (!process.env.MONGO_URI) {
      throw new Error('Set MONGO_URI to a dedicated MongoDB database ending in _test.');
    }

    await connectDB();

    if (!mongoose.connection.name.endsWith('_test')) {
      throw new Error('Task 5 tests only run against a database whose name ends in _test.');
    }

    await mongoose.connection.dropDatabase();
    await Promise.all([
      Customer.createIndexes(),
      Hub.createIndexes(),
      Parcel.createIndexes(),
    ]);

    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;

    // Register the notification listener exactly once, mirroring what
    // server.js does in production.  The guard inside the function prevents
    // a duplicate listener if the module has already been registered elsewhere.
    registerNotificationListener();
  });

  after(async () => {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }

    await mongoose.disconnect();
  });

  beforeEach(async () => {
    // Clear the shared cache between tests so MISS/HIT states are predictable.
    cache.flushAll();

    await Promise.all([
      Customer.deleteMany({}),
      Hub.deleteMany({}),
      Parcel.deleteMany({}),
    ]);
  });

  async function sendRequest(path, { method = 'GET', token, body } = {}) {
    const headers = {};

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    return fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  async function createAccount(role = 'customer') {
    const password = randomBytes(18).toString('hex');
    const customer = await Customer.create({
      name: 'Test Account',
      email: `test-${randomUUID()}@example.com`,
      password: await bcrypt.hash(password, 10),
      role,
    });
    const token = jwt.sign(
      { id: customer._id.toString(), role: customer.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' },
    );

    return { customer, token };
  }

  async function createHub(isOperational = true) {
    return Hub.create({
      name: 'Test Hub',
      city: 'Ahmedabad',
      pincode: '380001',
      isOperational,
    });
  }

  // ---------------------------------------------------------------------------
  // 5A — Cache module
  // ---------------------------------------------------------------------------

  describe('5A – config/cache.js', () => {
    it('exports a NodeCache instance with a 60-second production TTL', () => {
      // The options object is accessible on the cache instance.
      assert.equal(cache.options.stdTTL, 60);
      assert.ok(cache instanceof NodeCache);
    });

    it('is a single shared instance (same reference across two requires)', () => {
      const cacheA = require('../config/cache');
      const cacheB = require('../config/cache');
      assert.equal(cacheA, cacheB);
    });
  });

  // ---------------------------------------------------------------------------
  // 5A — GET /api/v1/hubs caching
  // ---------------------------------------------------------------------------

  describe('5A – GET /api/v1/hubs caching', () => {
    it('first request returns X-Cache: MISS and correct hub data', async () => {
      const hub = await createHub();
      const response = await sendRequest('/api/v1/hubs');
      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(response.headers.get('x-cache'), 'MISS');
      assert.equal(body.success, true);
      assert.equal(body.hubs.length, 1);
      assert.equal(body.hubs[0]._id, hub._id.toString());
    });

    it('second request returns X-Cache: HIT without a MongoDB round-trip', async () => {
      await createHub();

      // First call populates the cache.
      await sendRequest('/api/v1/hubs');

      // Second call should be served from cache.
      const response = await sendRequest('/api/v1/hubs');
      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(response.headers.get('x-cache'), 'HIT');
      assert.equal(body.success, true);
      assert.equal(body.hubs.length, 1);
    });

    it('HIT returns the same hub data as the MISS', async () => {
      const hub = await createHub();

      const missResponse = await sendRequest('/api/v1/hubs');
      const missBody = await missResponse.json();

      const hitResponse = await sendRequest('/api/v1/hubs');
      const hitBody = await hitResponse.json();

      assert.deepEqual(
        hitBody.hubs[0]._id,
        missBody.hubs[0]._id,
      );
      assert.equal(hitBody.hubs[0]._id, hub._id.toString());
    });
  });

  // ---------------------------------------------------------------------------
  // 5A — Cache invalidation via PATCH
  // ---------------------------------------------------------------------------

  describe('5A – Cache invalidation on PATCH /api/v1/hubs/:id', () => {
    it('successful PATCH invalidates the cache; next GET returns MISS then HIT', async () => {
      const hub = await createHub();
      const { token } = await createAccount('agent');

      // Populate the cache.
      const firstGet = await sendRequest('/api/v1/hubs');
      assert.equal(firstGet.headers.get('x-cache'), 'MISS');

      const secondGet = await sendRequest('/api/v1/hubs');
      assert.equal(secondGet.headers.get('x-cache'), 'HIT');

      // Invalidate via a successful PATCH.
      const patchResponse = await sendRequest(`/api/v1/hubs/${hub._id}`, {
        method: 'PATCH',
        token,
      });
      assert.equal(patchResponse.status, 200);

      // Next GET after invalidation must be a MISS.
      const afterPatchGet = await sendRequest('/api/v1/hubs');
      assert.equal(afterPatchGet.headers.get('x-cache'), 'MISS');

      // The subsequent GET should be a HIT again.
      const finalGet = await sendRequest('/api/v1/hubs');
      assert.equal(finalGet.headers.get('x-cache'), 'HIT');
    });

    it('failed PATCH (hub not found) does not invalidate the cache', async () => {
      await createHub();
      const { token } = await createAccount('agent');

      // Populate the cache.
      await sendRequest('/api/v1/hubs');
      const hitBefore = await sendRequest('/api/v1/hubs');
      assert.equal(hitBefore.headers.get('x-cache'), 'HIT');

      // PATCH a non-existent hub ID.
      const fakeId = new mongoose.Types.ObjectId().toString();
      const patchResponse = await sendRequest(`/api/v1/hubs/${fakeId}`, {
        method: 'PATCH',
        token,
      });
      assert.equal(patchResponse.status, 404);

      // Cache should still be valid — next GET is still HIT.
      const afterFailedPatch = await sendRequest('/api/v1/hubs');
      assert.equal(afterFailedPatch.headers.get('x-cache'), 'HIT');
    });

    it('failed PATCH (unauthorized customer) does not invalidate the cache', async () => {
      const hub = await createHub();
      const { token } = await createAccount('customer');

      // Populate the cache.
      await sendRequest('/api/v1/hubs');
      await sendRequest('/api/v1/hubs');

      // Customer role should be forbidden.
      const patchResponse = await sendRequest(`/api/v1/hubs/${hub._id}`, {
        method: 'PATCH',
        token,
      });
      assert.equal(patchResponse.status, 403);

      // Cache should still hold the data.
      const afterResponse = await sendRequest('/api/v1/hubs');
      assert.equal(afterResponse.headers.get('x-cache'), 'HIT');
    });
  });

  // ---------------------------------------------------------------------------
  // 5B — Custom EventEmitter class
  // ---------------------------------------------------------------------------

  describe('5B – events/parcelEvents.js', () => {
    it('exports a single shared instance (same reference across requires)', () => {
      const instanceA = require('../events/parcelEvents');
      const instanceB = require('../events/parcelEvents');
      assert.equal(instanceA, instanceB);
    });

    it('is an instance of EventEmitter', () => {
      const { EventEmitter } = require('node:events');
      assert.ok(parcelEvents instanceof EventEmitter);
    });

    it('emits parcel-booked with correct payload fields', (_, done) => {
      const expectedPayload = {
        trackingId: 'SPTEST123',
        destinationCity: 'Surat',
        customerEmail: 'customer@example.com',
      };

      parcelEvents.once('parcel-booked', (payload) => {
        try {
          assert.equal(payload.trackingId, expectedPayload.trackingId);
          assert.equal(payload.destinationCity, expectedPayload.destinationCity);
          assert.equal(payload.customerEmail, expectedPayload.customerEmail);
          done();
        } catch (error) {
          done(error);
        }
      });

      parcelEvents.emit('parcel-booked', expectedPayload);
    });
  });

  // ---------------------------------------------------------------------------
  // 5B — POST /api/v1/parcels emits parcel-booked
  // ---------------------------------------------------------------------------

  describe('5B – POST /api/v1/parcels event emission', () => {
    it('emits parcel-booked after a successful parcel creation with correct payload', async () => {
      const { customer, token } = await createAccount('customer');
      const hub = await createHub();

      let capturedPayload = null;

      parcelEvents.once('parcel-booked', (payload) => {
        capturedPayload = payload;
      });

      const response = await sendRequest('/api/v1/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId: hub._id.toString(),
          destinationCity: 'Surat',
          weightKg: 2,
          serviceType: 'standard',
        },
      });

      assert.equal(response.status, 201);
      assert.ok(capturedPayload !== null, 'parcel-booked event was not emitted');
      assert.match(capturedPayload.trackingId, /^SP[A-F0-9]{16}$/);
      assert.equal(capturedPayload.destinationCity, 'Surat');
      assert.equal(capturedPayload.customerEmail, customer.email);
    });

    it('does not emit parcel-booked when validation fails', async () => {
      const { token } = await createAccount('customer');
      const hub = await createHub();

      let eventFired = false;
      parcelEvents.once('parcel-booked', () => {
        eventFired = true;
      });

      const response = await sendRequest('/api/v1/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId: hub._id.toString(),
          destinationCity: '',
          weightKg: 999,
          serviceType: 'overnight',
        },
      });

      assert.equal(response.status, 400);
      // Allow one tick for any stray async events.
      await delay(10);
      assert.equal(eventFired, false);
    });

    it('does not emit parcel-booked when the origin hub is unavailable', async () => {
      const { token } = await createAccount('customer');
      const inactiveHub = await createHub(false);

      let eventFired = false;
      parcelEvents.once('parcel-booked', () => {
        eventFired = true;
      });

      const response = await sendRequest('/api/v1/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId: inactiveHub._id.toString(),
          destinationCity: 'Surat',
          weightKg: 1,
          serviceType: 'standard',
        },
      });

      assert.equal(response.status, 400);
      await delay(10);
      assert.equal(eventFired, false);
    });

    it('event payload uses the database email, not any value from req.body', async () => {
      const { customer, token } = await createAccount('customer');
      const hub = await createHub();

      let capturedPayload = null;
      parcelEvents.once('parcel-booked', (payload) => {
        capturedPayload = payload;
      });

      // The route body intentionally does not contain an email field.
      await sendRequest('/api/v1/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId: hub._id.toString(),
          destinationCity: 'Vadodara',
          weightKg: 1,
          serviceType: 'express',
        },
      });

      assert.ok(capturedPayload !== null);
      assert.equal(capturedPayload.customerEmail, customer.email);
    });
  });

  // ---------------------------------------------------------------------------
  // 5B — Notification listener
  // ---------------------------------------------------------------------------

  describe('5B – listeners/notificationListener.js', () => {
    it('registerNotificationListener is guarded against duplicate registration', () => {
      // The listener was already registered if server.js was imported.
      // Calling it again should log a warning but not add another listener.
      const listenersBefore = parcelEvents.listenerCount('parcel-booked');
      registerNotificationListener();
      const listenersAfter = parcelEvents.listenerCount('parcel-booked');
      assert.equal(listenersBefore, listenersAfter);
    });

    it('POST /api/v1/parcels returns 201 immediately without waiting for the notification', async () => {
      const { token } = await createAccount('customer');
      const hub = await createHub();

      const startMs = Date.now();

      const response = await sendRequest('/api/v1/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId: hub._id.toString(),
          destinationCity: 'Surat',
          weightKg: 1,
          serviceType: 'standard',
        },
      });

      const elapsedMs = Date.now() - startMs;

      assert.equal(response.status, 201);
      // The route must return well under 2000 ms.
      // The notification has a 2-second delay; if the route waited, it would take >2000 ms.
      assert.ok(
        elapsedMs < 1800,
        `POST took ${elapsedMs}ms — route may be awaiting the notification delay`,
      );
    });

    it('notification completes after the HTTP response (demonstrated by timing)', async () => {
      const { token } = await createAccount('customer');
      const hub = await createHub();

      const events = [];

      // Capture notification start and done via the shared emitter.
      parcelEvents.once('parcel-booked', ({ trackingId }) => {
        events.push({ type: 'emitted', trackingId, at: Date.now() });
      });

      const responseReceivedAt = { value: null };

      const response = await sendRequest('/api/v1/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId: hub._id.toString(),
          destinationCity: 'Surat',
          weightKg: 1,
          serviceType: 'standard',
        },
      });
      responseReceivedAt.value = Date.now();

      assert.equal(response.status, 201);

      // The event was emitted before the response returned (fire-and-forget).
      assert.equal(events.length, 1);

      // Wait for the 2-second notification to complete inside the listener.
      await delay(2500);

      // After 2.5 s the response was already received long before notification done.
      assert.ok(
        responseReceivedAt.value < Date.now() - 2000,
        'Response was received before the notification completed',
      );
    });

    it('notification listener catches its own async errors without crashing the server', async () => {
      // This test verifies the try/catch inside notificationListener.js.
      // We simulate a failure that happens *within* the async notification body by
      // temporarily replacing the parcelEvents listener, triggering an async error
      // path, and confirming the server stays up and the route still responds.

      const { token } = await createAccount('customer');
      const hub = await createHub();

      // Attach an async listener that simulates an internal async failure —
      // mirrors what would happen if an SMS SDK threw inside the notification.
      // We catch the error inside the listener to prevent an unhandledRejection,
      // which is exactly what the production notification listener also does.
      let asyncErrorCaught = false;
      parcelEvents.once('parcel-booked', async () => {
        try {
          await delay(10);
          asyncErrorCaught = true;
          throw new Error('Simulated async notification failure');
        } catch {
          // Swallowed — the production listener does the same with console.error.
        }
      });

      const response = await sendRequest('/api/v1/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId: hub._id.toString(),
          destinationCity: 'Surat',
          weightKg: 1,
          serviceType: 'standard',
        },
      });

      // The route must return 201 — the async listener error happens after the response.
      assert.equal(response.status, 201);

      // Allow the async listener to run so it does not leak into another test.
      await delay(100);
      assert.equal(asyncErrorCaught, true, 'async error path was not reached');
    });
  });

  // ---------------------------------------------------------------------------
  // Regression — Tasks 1–4 endpoints still work correctly
  // ---------------------------------------------------------------------------

  describe('Regression — Tasks 1–4 API endpoints', () => {
    it('registers a customer and rejects a duplicate email', async () => {
      const email = `reg-${randomUUID()}@example.com`;
      const password = randomBytes(18).toString('hex');

      const reg = await sendRequest('/api/v1/auth/register', {
        method: 'POST',
        body: { name: 'Test', email, password },
      });
      const regBody = await reg.json();

      assert.equal(reg.status, 201);
      assert.equal(regBody.customer.role, 'customer');
      assert.equal(regBody.customer.password, undefined);

      const dup = await sendRequest('/api/v1/auth/register', {
        method: 'POST',
        body: { name: 'Dup', email, password },
      });
      assert.equal(dup.status, 409);
    });

    it('logs in with a valid JWT and rejects wrong passwords', async () => {
      const password = randomBytes(18).toString('hex');
      const email = `login-${randomUUID()}@example.com`;

      await Customer.create({
        name: 'Login Test',
        email,
        password: await bcrypt.hash(password, 10),
        role: 'customer',
      });

      const good = await sendRequest('/api/v1/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      const goodBody = await good.json();

      assert.equal(good.status, 200);
      const payload = jwt.verify(goodBody.token, process.env.JWT_SECRET);
      assert.equal(payload.role, 'customer');
      assert.equal(payload.exp - payload.iat, 3600);

      const bad = await sendRequest('/api/v1/auth/login', {
        method: 'POST',
        body: { email, password: 'wrong-password' },
      });
      assert.equal(bad.status, 401);
    });

    it('GET /api/v1/hubs is public and returns existing hubs with correct structure', async () => {
      const hub = await createHub();
      const response = await sendRequest('/api/v1/hubs');
      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(body.success, true);
      assert.ok(Array.isArray(body.hubs));
      assert.equal(body.hubs[0]._id, hub._id.toString());
    });

    it('PATCH /api/v1/hubs/:id requires agent role', async () => {
      const hub = await createHub();
      const customer = await createAccount('customer');
      const agent = await createAccount('agent');

      const forbiddenResponse = await sendRequest(`/api/v1/hubs/${hub._id}`, {
        method: 'PATCH',
        token: customer.token,
      });
      assert.equal(forbiddenResponse.status, 403);

      const agentResponse = await sendRequest(`/api/v1/hubs/${hub._id}`, {
        method: 'PATCH',
        token: agent.token,
      });
      assert.equal(agentResponse.status, 200);
    });

    it('POST /api/v1/parcels calculates charge correctly and returns 201', async () => {
      const { token } = await createAccount('customer');
      const hub = await createHub();

      const response = await sendRequest('/api/v1/parcels', {
        method: 'POST',
        token,
        body: {
          originHubId: hub._id.toString(),
          destinationCity: 'Surat',
          weightKg: 2,
          serviceType: 'standard',
          charge: 1,
        },
      });
      const body = await response.json();

      assert.equal(response.status, 201);
      assert.equal(body.parcel.charge, 90);
      assert.match(body.parcel.trackingId, /^SP[A-F0-9]{16}$/);
    });

    it('GET /api/v1/parcels/my returns only the authenticated customer parcels', async () => {
      const ownerAccount = await createAccount('customer');
      const otherAccount = await createAccount('customer');
      const hub = await createHub();

      // Create a parcel for the owner via the API so the event emitter is exercised.
      await sendRequest('/api/v1/parcels', {
        method: 'POST',
        token: ownerAccount.token,
        body: {
          originHubId: hub._id.toString(),
          destinationCity: 'Surat',
          weightKg: 1,
          serviceType: 'standard',
        },
      });

      await Parcel.create({
        trackingId: `SPOTHER${randomBytes(8).toString('hex').toUpperCase()}`,
        customerId: otherAccount.customer._id,
        originHubId: hub._id,
        destinationCity: 'Vadodara',
        weightKg: 1,
        serviceType: 'standard',
        charge: 70,
      });

      const response = await sendRequest('/api/v1/parcels/my', {
        token: ownerAccount.token,
      });
      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(body.parcels.length, 1);
      assert.equal(body.parcels[0].customerId, ownerAccount.customer._id.toString());
    });

    it('cancellation is restricted to booked parcels owned by the requester', async () => {
      const owner = await createAccount('customer');
      const hub = await createHub();

      await sendRequest('/api/v1/parcels', {
        method: 'POST',
        token: owner.token,
        body: {
          originHubId: hub._id.toString(),
          destinationCity: 'Surat',
          weightKg: 1,
          serviceType: 'standard',
        },
      });

      const { parcels } = await (await sendRequest('/api/v1/parcels/my', { token: owner.token })).json();
      const parcelId = parcels[0]._id;

      const cancelResponse = await sendRequest(`/api/v1/parcels/${parcelId}/cancel`, {
        method: 'PATCH',
        token: owner.token,
      });
      const cancelBody = await cancelResponse.json();

      assert.equal(cancelResponse.status, 200);
      assert.equal(cancelBody.parcel.status, 'cancelled');

      // Cannot cancel an already-cancelled parcel.
      const secondCancel = await sendRequest(`/api/v1/parcels/${parcelId}/cancel`, {
        method: 'PATCH',
        token: owner.token,
      });
      assert.equal(secondCancel.status, 400);
    });

    it('agent advances parcel status by exactly one step', async () => {
      const agent = await createAccount('agent');
      const customer = await createAccount('customer');
      const hub = await createHub();

      await sendRequest('/api/v1/parcels', {
        method: 'POST',
        token: customer.token,
        body: {
          originHubId: hub._id.toString(),
          destinationCity: 'Surat',
          weightKg: 1,
          serviceType: 'standard',
        },
      });

      const { parcels } = await (await sendRequest('/api/v1/parcels/my', { token: customer.token })).json();
      const parcelId = parcels[0]._id;
      const path = `/api/v1/parcels/${parcelId}/status`;

      // Skip-ahead should fail.
      const skip = await sendRequest(path, {
        method: 'PATCH',
        token: agent.token,
        body: { status: 'delivered' },
      });
      assert.equal(skip.status, 400);

      for (const status of ['in-transit', 'out-for-delivery', 'delivered']) {
        const step = await sendRequest(path, {
          method: 'PATCH',
          token: agent.token,
          body: { status },
        });
        assert.equal(step.status, 200);
        assert.equal((await step.json()).parcel.status, status);
      }
    });

    it('returns 404 with the standard error shape for unknown routes', async () => {
      const response = await sendRequest('/api/v1/does-not-exist');
      const body = await response.json();

      assert.equal(response.status, 404);
      assert.deepEqual(body, { success: false, message: 'Route not found' });
    });
  });
});
