require('dotenv').config();

const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const { after, before, beforeEach, describe, it } = require('node:test');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const app = require('../app');
const connectDB = require('../config/db');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');

process.env.JWT_SECRET ||= randomBytes(32).toString('hex');

describe('SwiftParcel REST API', { concurrency: false }, () => {
  let server;
  let baseUrl;

  before(async () => {
    if (!process.env.MONGO_URI) {
      throw new Error('Set MONGO_URI to a dedicated MongoDB database ending in _test.');
    }

    await connectDB();

    if (!mongoose.connection.name.endsWith('_test')) {
      throw new Error('API tests only run against a database whose name ends in _test.');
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

  async function createParcel(customer, hub, status = 'booked') {
    return Parcel.create({
      trackingId: `SPTEST${randomBytes(8).toString('hex').toUpperCase()}`,
      customerId: customer._id,
      originHubId: hub._id,
      destinationCity: 'Surat',
      weightKg: 1,
      serviceType: 'standard',
      charge: 70,
      status,
    });
  }

  it('registers customers, hashes passwords, ignores requested roles, and rejects duplicate email', async () => {
    const password = randomBytes(18).toString('hex');
    const email = `register-${randomUUID()}@example.com`;
    const registration = await sendRequest('/api/v1/auth/register', {
      method: 'POST',
      body: {
        name: 'New Customer',
        email,
        password,
        phone: '9876543210',
        role: 'agent',
      },
    });
    const registrationBody = await registration.json();
    const storedCustomer = await Customer.findOne({ email }).select('+password');

    assert.equal(registration.status, 201);
    assert.equal(registrationBody.customer.role, 'customer');
    assert.equal(registrationBody.customer.password, undefined);
    assert.notEqual(storedCustomer.password, password);
    assert.equal(await bcrypt.compare(password, storedCustomer.password), true);

    const duplicate = await sendRequest('/api/v1/auth/register', {
      method: 'POST',
      body: { name: 'Duplicate', email, password },
    });

    assert.equal(duplicate.status, 409);
  });

  it('logs in with a one-hour JWT and does not expose the password hash', async () => {
    const password = randomBytes(18).toString('hex');
    const email = `login-${randomUUID()}@example.com`;

    await Customer.create({
      name: 'Login Customer',
      email,
      password: await bcrypt.hash(password, 10),
      role: 'customer',
    });

    const response = await sendRequest('/api/v1/auth/login', {
      method: 'POST',
      body: { email: email.toUpperCase(), password },
    });
    const responseBody = await response.json();
    const payload = jwt.verify(responseBody.token, process.env.JWT_SECRET);

    assert.equal(response.status, 200);
    assert.equal(responseBody.customer.password, undefined);
    assert.equal(payload.role, 'customer');
    assert.equal(payload.exp - payload.iat, 3600);

    const invalidLogin = await sendRequest('/api/v1/auth/login', {
      method: 'POST',
      body: { email, password: randomBytes(18).toString('hex') },
    });

    assert.equal(invalidLogin.status, 401);
  });

  it('returns hubs publicly and restricts hub toggling to agents', async () => {
    const hub = await createHub();
    const hubsResponse = await sendRequest('/api/v1/hubs');
    const hubsBody = await hubsResponse.json();
    const customer = await createAccount();
    const agent = await createAccount('agent');

    assert.equal(hubsResponse.status, 200);
    assert.equal(hubsBody.hubs.length, 1);
    assert.equal(hubsBody.hubs[0]._id, hub._id.toString());

    const forbiddenResponse = await sendRequest(`/api/v1/hubs/${hub._id}`, {
      method: 'PATCH',
      token: customer.token,
    });
    assert.equal(forbiddenResponse.status, 403);

    const toggleResponse = await sendRequest(`/api/v1/hubs/${hub._id}`, {
      method: 'PATCH',
      token: agent.token,
    });
    const toggleBody = await toggleResponse.json();

    assert.equal(toggleResponse.status, 200);
    assert.equal(toggleBody.hub.isOperational, false);

    const invalidIdResponse = await sendRequest('/api/v1/hubs/not-an-object-id', {
      method: 'PATCH',
      token: agent.token,
    });
    assert.equal(invalidIdResponse.status, 400);
  });

  it('requires a valid Bearer token and customer role for parcel access', async () => {
    const noTokenResponse = await sendRequest('/api/v1/parcels/my');
    const agent = await createAccount('agent');
    const agentResponse = await sendRequest('/api/v1/parcels/my', {
      token: agent.token,
    });
    const invalidTokenResponse = await sendRequest('/api/v1/parcels/my', {
      token: 'not-a-valid-token',
    });

    assert.equal(noTokenResponse.status, 401);
    assert.equal(agentResponse.status, 403);
    assert.equal(invalidTokenResponse.status, 401);
  });

  it('validates parcel input before booking and calculates the charge on the server', async () => {
    const { token } = await createAccount();
    const hub = await createHub();
    const invalidResponse = await sendRequest('/api/v1/parcels', {
      method: 'POST',
      token,
      body: {
        originHubId: hub._id.toString(),
        destinationCity: '',
        weightKg: 31,
        serviceType: 'overnight',
      },
    });
    assert.equal(invalidResponse.status, 400);
    assert.equal(await Parcel.countDocuments(), 0);

    const standardResponse = await sendRequest('/api/v1/parcels', {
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
    const standardBody = await standardResponse.json();

    assert.equal(standardResponse.status, 201);
    assert.equal(standardBody.parcel.charge, 90);
    assert.match(standardBody.parcel.trackingId, /^SP[A-F0-9]{16}$/);

    const expressResponse = await sendRequest('/api/v1/parcels', {
      method: 'POST',
      token,
      body: {
        originHubId: hub._id.toString(),
        destinationCity: 'Vadodara',
        weightKg: 2,
        serviceType: 'express',
      },
    });
    const expressBody = await expressResponse.json();

    assert.equal(expressResponse.status, 201);
    assert.equal(expressBody.parcel.charge, 135);

    const inactiveHub = await createHub(false);
    const unavailableHubResponse = await sendRequest('/api/v1/parcels', {
      method: 'POST',
      token,
      body: {
        originHubId: inactiveHub._id.toString(),
        destinationCity: 'Surat',
        weightKg: 1,
        serviceType: 'standard',
      },
    });
    assert.equal(unavailableHubResponse.status, 400);
  });

  it('lists only the authenticated customer parcels and populates the origin hub', async () => {
    const customer = await createAccount();
    const anotherCustomer = await createAccount();
    const hub = await createHub();
    const ownParcel = await createParcel(customer.customer, hub);
    await createParcel(anotherCustomer.customer, hub);

    const response = await sendRequest('/api/v1/parcels/my', {
      token: customer.token,
    });
    const responseBody = await response.json();

    assert.equal(response.status, 200);
    assert.equal(responseBody.parcels.length, 1);
    assert.equal(responseBody.parcels[0]._id, ownParcel._id.toString());
    assert.equal(responseBody.parcels[0].originHubId.name, 'Test Hub');
  });

  it('allows owners to cancel only their own booked parcels', async () => {
    const owner = await createAccount();
    const otherCustomer = await createAccount();
    const hub = await createHub();
    const bookedParcel = await createParcel(owner.customer, hub);
    const movingParcel = await createParcel(owner.customer, hub, 'in-transit');

    const forbiddenResponse = await sendRequest(
      `/api/v1/parcels/${bookedParcel._id}/cancel`,
      { method: 'PATCH', token: otherCustomer.token },
    );
    assert.equal(forbiddenResponse.status, 403);

    const cancelResponse = await sendRequest(
      `/api/v1/parcels/${bookedParcel._id}/cancel`,
      { method: 'PATCH', token: owner.token },
    );
    const cancelBody = await cancelResponse.json();
    assert.equal(cancelResponse.status, 200);
    assert.equal(cancelBody.parcel.status, 'cancelled');

    const movingCancelResponse = await sendRequest(
      `/api/v1/parcels/${movingParcel._id}/cancel`,
      { method: 'PATCH', token: owner.token },
    );
    assert.equal(movingCancelResponse.status, 400);
  });

  it('allows agents to advance parcel statuses by exactly one state', async () => {
    const agent = await createAccount('agent');
    const customer = await createAccount();
    const hub = await createHub();
    const parcel = await createParcel(customer.customer, hub);
    const cancelledParcel = await createParcel(customer.customer, hub, 'cancelled');
    const path = `/api/v1/parcels/${parcel._id}/status`;

    const skippedResponse = await sendRequest(path, {
      method: 'PATCH',
      token: agent.token,
      body: { status: 'delivered' },
    });
    assert.equal(skippedResponse.status, 400);

    for (const status of ['in-transit', 'out-for-delivery', 'delivered']) {
      const response = await sendRequest(path, {
        method: 'PATCH',
        token: agent.token,
        body: { status },
      });
      const responseBody = await response.json();
      assert.equal(response.status, 200);
      assert.equal(responseBody.parcel.status, status);
    }

    const backwardsResponse = await sendRequest(path, {
      method: 'PATCH',
      token: agent.token,
      body: { status: 'in-transit' },
    });
    assert.equal(backwardsResponse.status, 400);

    const cancelledResponse = await sendRequest(
      `/api/v1/parcels/${cancelledParcel._id}/status`,
      {
        method: 'PATCH',
        token: agent.token,
        body: { status: 'booked' },
      },
    );
    assert.equal(cancelledResponse.status, 400);
  });

  it('returns the required structured response for unknown routes', async () => {
    const response = await sendRequest('/api/v1/not-a-route');
    const responseBody = await response.json();

    assert.equal(response.status, 404);
    assert.deepEqual(responseBody, {
      success: false,
      message: 'Route not found',
    });
  });
});
