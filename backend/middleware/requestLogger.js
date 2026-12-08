function requestLogger(req, res, next) {
  const startedAt = Date.now();
  const requestMethod = req.method;
  const requestPath = req.path;

  res.on('finish', () => {
    const elapsedMilliseconds = Date.now() - startedAt;
    console.log(
      `${requestMethod} ${requestPath} ${res.statusCode} ${elapsedMilliseconds}ms`,
    );
  });

  next();
}

module.exports = requestLogger;
