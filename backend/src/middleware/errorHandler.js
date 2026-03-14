/**
 * Central error handler for API. Maps known errors (Prisma, validation) to
 * consistent JSON shape and status codes. Logs with context in non-production.
 */
function errorHandler(err, req, res, next) {
  const isDev = process.env.NODE_ENV !== 'production';

  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'Something went wrong';
  let status = err.status || 500;
  const details = Array.isArray(err.details) ? err.details : [];

  // Prisma known codes: map to HTTP and user-friendly messages
  if (err.code === 'P2025') {
    code = 'NOT_FOUND';
    message = err.meta?.modelName ? `${err.meta.modelName} not found` : 'Record not found';
    status = 404;
  } else if (err.code === 'P2002') {
    code = 'CONFLICT';
    message = 'A record with this value already exists';
    status = 409;
  } else if (err.code === 'P2003') {
    code = 'VALIDATION_ERROR';
    message = 'Referenced record does not exist';
    status = 400;
  } else if (err.code === 'P2014') {
    code = 'VALIDATION_ERROR';
    message = 'Operation would violate a required relation';
    status = 400;
  } else if (typeof err.status === 'number' && err.status >= 400 && err.status < 500) {
    status = err.status;
    if (err.code) code = err.code;
  }

  if (status >= 500 && isDev) {
    console.error('[Error]', code, message, err.stack || '');
  } else if (status >= 500) {
    console.error('[Error]', code, message);
    message = 'An unexpected error occurred. Please try again.';
  }

  res.status(status).json({
    success: false,
    error: { code, message, details },
  });
}

module.exports = errorHandler;
