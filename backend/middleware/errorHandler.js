function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map((fieldError) => fieldError.message);
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors,
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'A record with that value already exists.',
    });
  }

  if (error.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'The supplied ID or value is invalid.',
    });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request body.',
    });
  }

  console.error('Unhandled API error:', error.message);
  return res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred.',
  });
}

module.exports = errorHandler;
