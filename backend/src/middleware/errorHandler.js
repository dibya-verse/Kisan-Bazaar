function errorHandler(err, req, res, next) {
  console.error(err);
  const code = err.code || 'INTERNAL_ERROR';
  const message = err.message || 'Something went wrong';
  const status = err.status || 500;
  res.status(status).json({
    success: false,
    error: { code, message, details: err.details || [] },
  });
}

module.exports = errorHandler;
