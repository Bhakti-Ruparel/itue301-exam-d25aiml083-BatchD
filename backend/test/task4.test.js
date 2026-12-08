require('dotenv').config();

const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const { after, before, beforeEach, describe, it } = require('node:test');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const { seedHubs, seedHubRecords } = require('../seed');

describe('Task 4 model validation, indexes, and seeding', { concurrency: false }, () => {
  before(async () => {
    if (!process.env.MONGO_URI) {
      throw new Error('Set MONGO_URI to a dedicated MongoDB database ending in _test.');
    }

    await connectDB();

    if (!mongoose.connection.name.endsWith('_test')) {
      throw new Error('Task 4 tests only run against a database whose name ends in _test.');
    }

    await mongoose.connection.dropDatabase();
    await Promise.all([
      Customer.createIndexes(),
      Hub.createIndexes(),
      Parcel.createIndexes(),
    ]);
  });

  after(async () => {
    await mongoose.disconnect();
  });

  beforeEach(async () => {
    await Promise.all([
      Customer.deleteMany({}),
      Hub.deleteMany({}),
      Parcel.deleteMany({}),
    ]);
  });

  async function createCustomer() {
    return Customer.create({
      name: 'Test Customer',
      email: `test-${randomUUID()}@example.com`,
      password: await bcrypt.hash(randomBytes(18).toString('hex'), 10),
      phone: '9876543210',
    });
  }

  async function createHub() {
    return Hub.create({
      name: 'Test Hub',
      city: 'Ahmedabad',
      pincode: '380001',
      isOperational: true,
    });
  }

  function parcelValues(customer, hub, overrides = {}) {
    return {
      trackingId: `SPTEST${randomBytes(8).toString('hex').toUpperCase()}`,
      customerId: customer._id,
      originHubId: hub._id,
      destinationCity: 'Surat',
      weightKg: 1,
      serviceType: 'standard',
      charge: 70,
      ...overrides,
    };
  }

  it('saves valid customers and rejects invalid required fields and roles', async () => {
    const customer = await Customer.create({
      name: '  Test Customer  ',
      email: `  TEST-${randomUUID()}@EXAMPLE.COM  `,
      password: await bcrypt.hash(randomBytes(18).toString('hex'), 10),
      phone: '  9876543210  ',
      role: ' customer ',
    });

    assert.equal(customer.name, 'Test Customer');
    assert.equal(customer.email, customer.email.toLowerCase());
    assert.equal(customer.phone, '9876543210');
    assert.equal(customer.role, 'customer');
    assert.ok(customer.createdAt instanceof Date);
    assert.ok(customer.updatedAt instanceof Date);

    const invalidCustomer = new Customer({
      name: '',
      email: 'not-an-email',
      password: '',
      role: 'driver',
    });

    await assert.rejects(invalidCustomer.validate(), mongoose.Error.ValidationError);
  });

  it('enforces unique customer email in MongoDB', async () => {
    const firstCustomer = await createCustomer();
    const duplicateCustomer = new Customer({
      name: 'Duplicate Customer',
      email: firstCustomer.email,
      password: await bcrypt.hash(randomBytes(18).toString('hex'), 10),
    });

    await assert.rejects(duplicateCustomer.save(), (error) => error.code === 11000);
  });

  it('saves valid hubs and rejects invalid pincode values', async () => {
    const hub = await Hub.create({
      name: '  Ahmedabad Hub  ',
      city: '  Ahmedabad  ',
      pincode: ' 380001 ',
      isOperational: false,
    });

    assert.equal(hub.name, 'Ahmedabad Hub');
    assert.equal(hub.city, 'Ahmedabad');
    assert.equal(hub.pincode, '380001');
    assert.equal(hub.isOperational, false);

    const invalidHub = new Hub({
      name: 'Invalid Hub',
      city: 'Ahmedabad',
      pincode: '38000',
    });
    const invalidOperational = new Hub({
      name: 'Invalid State Hub',
      city: 'Ahmedabad',
      pincode: '380001',
      isOperational: 'perhaps',
    });

    await assert.rejects(invalidHub.validate(), mongoose.Error.ValidationError);
    await assert.rejects(
      invalidOperational.validate(),
      mongoose.Error.ValidationError,
    );
  });

  it('saves valid parcels and rejects invalid weight, type, status, and references', async () => {
    const customer = await createCustomer();
    const hub = await createHub();
    const parcel = await Parcel.create(
      parcelValues(customer, hub, {
        trackingId: `  SPTEST${randomBytes(8).toString('hex').toUpperCase()}  `,
        destinationCity: '  Surat  ',
        serviceType: ' standard ',
        status: ' booked ',
      }),
    );

    assert.equal(parcel.status, 'booked');
    assert.equal(parcel.destinationCity, 'Surat');
    assert.equal(parcel.serviceType, 'standard');
    assert.equal(parcel.trackingId, parcel.trackingId.trim());
    assert.ok(parcel.createdAt instanceof Date);
    assert.ok(parcel.updatedAt instanceof Date);

    const invalidWeight = new Parcel(
      parcelValues(customer, hub, { weightKg: 0.05 }),
    );
    const invalidService = new Parcel(
      parcelValues(customer, hub, { serviceType: 'overnight' }),
    );
    const invalidStatus = new Parcel(
      parcelValues(customer, hub, { status: 'pending' }),
    );
    const invalidCharge = new Parcel(
      parcelValues(customer, hub, { charge: -1 }),
    );
    const invalidReference = new Parcel(
      parcelValues(customer, hub, { customerId: 'not-an-object-id' }),
    );

    await assert.rejects(invalidWeight.validate(), mongoose.Error.ValidationError);
    await assert.rejects(invalidService.validate(), mongoose.Error.ValidationError);
    await assert.rejects(invalidStatus.validate(), mongoose.Error.ValidationError);
    await assert.rejects(invalidCharge.validate(), mongoose.Error.ValidationError);
    await assert.rejects(invalidReference.validate());
  });

  it('enforces unique tracking IDs and creates the required non-unique compound index', async () => {
    const customer = await createCustomer();
    const hub = await createHub();
    const firstParcel = await Parcel.create(parcelValues(customer, hub));
    const duplicateParcel = new Parcel(
      parcelValues(customer, hub, { trackingId: firstParcel.trackingId }),
    );

    await assert.rejects(duplicateParcel.save(), (error) => error.code === 11000);

    const indexes = await Parcel.collection.indexes();
    const customerParcelIndex = indexes.find(
      (index) => index.key.customerId === 1 && index.key.createdAt === -1,
    );
    const trackingIndex = indexes.find((index) => index.key.trackingId === 1);

    assert.ok(customerParcelIndex);
    assert.equal(customerParcelIndex.unique, undefined);
    assert.equal(trackingIndex.unique, true);
  });

  it('upserts the three sample hubs repeatedly without deleting customer or parcel data', async () => {
    const firstRun = await seedHubs();
    const seededHubs = await Hub.find().sort({ name: 1 });
    const customer = await createCustomer();
    const ahmedabadHub = await Hub.findOne({ name: 'Ahmedabad Central' });
    await Parcel.create(parcelValues(customer, ahmedabadHub));

    const secondRun = await seedHubs();
    const thirdRun = await seedHubs();

    assert.equal(seedHubRecords.length, 3);
    assert.equal(firstRun.filter((result) => result.inserted).length, 3);
    assert.equal(seededHubs.find((hub) => hub.name === 'Surat Hub').isOperational, false);
    assert.equal(secondRun.filter((result) => result.inserted).length, 0);
    assert.equal(thirdRun.filter((result) => result.inserted).length, 0);
    assert.equal(await Hub.countDocuments(), 3);
    assert.equal(await Customer.countDocuments(), 1);
    assert.equal(await Parcel.countDocuments(), 1);
  });
});
