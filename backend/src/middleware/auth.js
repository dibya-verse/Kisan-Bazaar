const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function sendUnauthorized(res) {
  res.status(401).json({
    success: false,
    error: { code: 'UNAUTHORIZED', message: 'Authentication required', details: [] },
  });
}

function sendForbidden(res) {
  res.status(403).json({
    success: false,
    error: { code: 'FORBIDDEN', message: 'Insufficient permissions', details: [] },
  });
}

async function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return sendUnauthorized(res);
  }
  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, req.app.get('jwtSecret'));
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    if (!user) return sendUnauthorized(res);
    req.user = user;
    next();
  } catch (err) {
    return sendUnauthorized(res);
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return sendUnauthorized(res);
    if (!roles.includes(req.user.role)) return sendForbidden(res);
    next();
  };
}

module.exports = { authMiddleware, requireRole, sendUnauthorized, sendForbidden };
