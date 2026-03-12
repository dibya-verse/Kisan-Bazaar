/**
 * Logs HTTP request and response to console for debugging.
 * Skips /health and static assets to reduce noise.
 */
function requestLogger(req, res, next) {
  const start = Date.now();
  const method = req.method;
  const url = req.originalUrl || req.url;

  if (url === '/health' || url.startsWith('/api-docs')) {
    return next();
  }

  const logResponse = () => {
    const duration = Date.now() - start;
    const status = res.statusCode;
    const logLine = `${method} ${url} → ${status} (${duration}ms)`;
    if (status >= 400) {
      console.error('[API]', logLine);
    } else {
      console.log('[API]', logLine);
    }
  };

  res.on('finish', logResponse);
  res.on('close', () => {
    if (!res.writableFinished) logResponse();
  });

  if (url.startsWith('/api/') && ['POST', 'PUT', 'PATCH'].includes(method) && req.body && Object.keys(req.body).length > 0) {
    const bodyPreview = JSON.stringify(req.body).slice(0, 200);
    console.log('[API] Request body:', bodyPreview + (bodyPreview.length >= 200 ? '...' : ''));
  }

  next();
}

module.exports = requestLogger;
