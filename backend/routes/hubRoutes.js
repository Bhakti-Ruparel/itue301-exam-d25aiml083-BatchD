const express = require('express');
const Hub = require('../models/Hub');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.get('/', async (req, res) => {
  const hubs = await Hub.find();
  return res.json({ success: true, hubs });
});

router.patch('/:id', authGuard, authorize('agent'), async (req, res) => {
  const hub = await Hub.findById(req.params.id);

  if (!hub) {
    return res.status(404).json({
      success: false,
      message: 'Hub not found.',
    });
  }

  hub.isOperational = !hub.isOperational;
  await hub.save();

  return res.json({ success: true, hub });
});

module.exports = router;
