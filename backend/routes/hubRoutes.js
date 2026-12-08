const express = require('express');
const Hub = require('../models/Hub');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const cache = require('../config/cache');

const router = express.Router();

const HUB_CACHE_KEY = 'hubs:all';

// GET /api/v1/hubs
// Public endpoint. Returns all hubs.
// Caches the result for 60 seconds (stdTTL set in config/cache.js).
// Adds X-Cache: HIT or X-Cache: MISS to every response.
router.get('/', async (req, res) => {
  const cached = cache.get(HUB_CACHE_KEY);

  if (cached !== undefined) {
    // Cache HIT — return stored data without touching MongoDB.
    res.set('X-Cache', 'HIT');
    return res.json({ success: true, hubs: cached });
  }

  // Cache MISS — query MongoDB and store the result.
  const hubs = await Hub.find();

  // Only cache a successful database result.
  cache.set(HUB_CACHE_KEY, hubs);

  res.set('X-Cache', 'MISS');
  return res.json({ success: true, hubs });
});

// PATCH /api/v1/hubs/:id
// Agent-only endpoint. Toggles isOperational on the hub.
// Invalidates hubs:all cache only after a successful database update.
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

  // Database update succeeded — invalidate the stale cache entry.
  cache.del(HUB_CACHE_KEY);

  return res.json({ success: true, hub });
});

module.exports = router;
