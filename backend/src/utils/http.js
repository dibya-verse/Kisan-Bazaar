function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function errorResponse(res, status, code, message, details = []) {
  return res.status(status).json({
    success: false,
    error: {
      code,
      message,
      details,
    },
  });
}

function validationError(res, message, details = []) {
  return errorResponse(res, 400, 'VALIDATION_ERROR', message, details);
}

function notFound(res, message, details = []) {
  return errorResponse(res, 404, 'NOT_FOUND', message, details);
}

function forbidden(res, message, details = []) {
  return errorResponse(res, 403, 'FORBIDDEN', message, details);
}

module.exports = {
  asyncHandler,
  errorResponse,
  validationError,
  notFound,
  forbidden,
};
