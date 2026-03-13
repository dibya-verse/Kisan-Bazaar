require('dotenv').config();

const isProduction = process.env.NODE_ENV === 'production';
const jwtSecret = process.env.JWT_SECRET || (!isProduction ? 'dev-secret' : null);
if (isProduction && !jwtSecret) {
  console.error('FATAL: JWT_SECRET must be set in production.');
  process.exit(1);
}

module.exports = {
  port: parseInt(process.env.PORT || '3000', 10),
  jwtSecret,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:8080',
};
