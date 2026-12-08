const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

const router = express.Router();
const passwordRounds = 10;

function customerResponse(customer) {
  return {
    _id: customer._id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    role: customer.role,
    createdAt: customer.createdAt,
    updatedAt: customer.updatedAt,
  };
}

router.post('/register', async (req, res) => {
  const { name, email, password, phone } = req.body || {};
  const errors = [];

  if (typeof name !== 'string' || !name.trim()) {
    errors.push('Name is required.');
  }

  if (typeof email !== 'string' || !email.trim()) {
    errors.push('Email is required.');
  }

  if (typeof password !== 'string' || !password) {
    errors.push('Password is required.');
  }

  if (phone !== undefined && typeof phone !== 'string') {
    errors.push('Phone must be a string.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Registration details are invalid.',
      errors,
    });
  }

  const hashedPassword = await bcrypt.hash(password, passwordRounds);
  const customer = await Customer.create({
    name,
    email,
    password: hashedPassword,
    phone,
    role: 'customer',
  });

  return res.status(201).json({
    success: true,
    customer: customerResponse(customer),
  });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};

  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required.',
    });
  }

  const customer = await Customer.findOne({ email: email.trim().toLowerCase() })
    .select('+password');

  if (!customer || !(await bcrypt.compare(password, customer.password))) {
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    });
  }

  const token = jwt.sign(
    { id: customer._id.toString(), role: customer.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' },
  );

  return res.json({
    success: true,
    token,
    customer: customerResponse(customer),
  });
});

module.exports = router;
