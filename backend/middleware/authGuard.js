const jwt = require('jsonwebtoken');

function authGuard(req, res, next) {
  const authorizationHeader = req.get('Authorization') || '';
  const bearerMatch = authorizationHeader.match(/^Bearer\s+(.+)$/i);

  if (!bearerMatch) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Provide a Bearer token.',
    });
  }

  try {
    const payload = jwt.verify(bearerMatch[1], process.env.JWT_SECRET);

    if (!payload.id || !payload.role) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired token.',
      });
    }

    req.user = { id: payload.id, role: payload.role };
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token.',
    });
  }
}

module.exports = authGuard;
