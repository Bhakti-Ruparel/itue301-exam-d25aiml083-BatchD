const NodeCache = require('node-cache');

/**
 * Shared in-memory cache instance for the SwiftParcel API.
 *
 * stdTTL  – default time-to-live in seconds (60 seconds for production use).
 * checkperiod – how often (seconds) the cache scans for expired entries.
 *
 * A single instance is created here and re-used by every module that
 * requires this file.  Never call `new NodeCache()` elsewhere.
 */
const cache = new NodeCache({
  stdTTL: 60,
  checkperiod: 10,
});

module.exports = cache;
